import test from 'node:test';
import assert from 'node:assert/strict';
import { validateInitData, signInitData } from '../src/services/initData.js';

const TOKEN = '123456789:TEST-TOKEN-SECRET';

test('to\'g\'ri imzolangan initData tekshiruvtan o\'tadi', () => {
  const initData = signInitData(
    { user: JSON.stringify({ id: 42, first_name: 'Aziz', last_name: 'Karimov' }) },
    TOKEN,
  );
  const r = validateInitData(initData, TOKEN);
  assert.equal(r.ok, true);
  assert.equal(r.user.id, 42);
  assert.equal(r.user.first_name, 'Aziz');
});

test('noto\'g\'ri token bilan imzolangan initData rad etiladi', () => {
  const initData = signInitData({ user: JSON.stringify({ id: 1 }) }, 'WRONG:TOKEN');
  const r = validateInitData(initData, TOKEN);
  assert.equal(r.ok, false);
});

test('hash o\'zgartirilsa — rad etiladi', () => {
  const initData = signInitData({ user: JSON.stringify({ id: 1 }) }, TOKEN);
  const params = new URLSearchParams(initData);
  params.set('hash', 'a'.repeat(64));
  const r = validateInitData(params.toString(), TOKEN);
  assert.equal(r.ok, false);
});

test('eski auth_date rad etiladi', async () => {
  const params = new URLSearchParams();
  params.set('user', JSON.stringify({ id: 5 }));
  params.set('auth_date', '1000000000'); // 2001-yil
  // to'g'ri imzo bilan, lekin juda eski
  const { createHmac } = await import('node:crypto');
  const entries = [...params.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  const dcs = entries.map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(TOKEN).digest();
  const hash = createHmac('sha256', secret).update(dcs).digest('hex');
  params.set('hash', hash);
  const r = validateInitData(params.toString(), TOKEN);
  assert.equal(r.ok, false);
  assert.match(r.error, /eski/);
});

test('initData bo\'sh bo\'lsa — xato qaytadi', () => {
  assert.equal(validateInitData('', TOKEN).ok, false);
  assert.equal(validateInitData(null, TOKEN).ok, false);
});
