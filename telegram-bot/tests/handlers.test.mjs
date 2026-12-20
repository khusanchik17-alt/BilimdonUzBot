import test from 'node:test';
import assert from 'node:assert/strict';

process.env.WEB_APP_URL = 'https://example.com';

const { mainKeyboard, deepLinkMarkup, WELCOME_TEXT, ABOUT_TEXT } = await import('../src/keyboards.js');

test('asosiy keyboard 6 ta tugmadan iborat', () => {
  const kb = mainKeyboard();
  const texts = kb.keyboard.flat().map((b) => b.text);
  assert.equal(texts.length, 6);
  assert.ok(texts.includes('📖 Loyiha haqida'));
  assert.ok(texts.includes('🌐 Saytda ishlash'));
  assert.ok(texts.includes('📝 Test ishlash'));
  assert.ok(texts.includes('🏆 Reyting'));
  assert.ok(texts.includes('👤 Profilim'));
  assert.ok(texts.includes('✍️ Murojaat'));
});

test('web_app tugmasi https WEB_APP_URL bilan yaratiladi', () => {
  const kb = mainKeyboard();
  const flat = kb.keyboard.flat();
  const webBtn = flat.find((b) => b.text === '🌐 Saytda ishlash');
  assert.ok(webBtn.web_app, 'web_app bo\'lishi kerak');
  assert.match(webBtn.web_app.url, /^https:/);
});

test('📝 Test ishlash tugmasi web_app bilan ?s=test ochadi', () => {
  const kb = mainKeyboard();
  const btn = kb.keyboard.flat().find((b) => b.text === '📝 Test ishlash');
  assert.ok(btn.web_app, "web_app bo'lishi kerak");
  assert.match(btn.web_app.url, /^https:/);
  assert.ok(btn.web_app.url.includes('?s=test'));
});

test('deep link markup to\'g\'ri parametr bilan keladi', () => {
  const m = deepLinkMarkup('test', '📝 Test ishlash');
  const btn = m.inline_keyboard[0][0];
  assert.equal(btn.text, '📝 Test ishlash');
  assert.ok(btn.web_app.url.includes('?s=test'));
});

test('welcome matni o\'zbek tilida va tugmalarni eslatadi', () => {
  assert.match(WELCOME_TEXT, /Bilimdon/);
  assert.match(WELCOME_TEXT, /test ishlab/);
  assert.ok(WELCOME_TEXT.length > 100);
  assert.match(ABOUT_TEXT, /250 savol/);
});

test('API client validatsiya funksiyalari import bo\'ladi', async () => {
  const api = await import('../src/api.js');
  assert.equal(typeof api.syncUser, 'function');
  assert.equal(typeof api.sendAppeal, 'function');
  assert.equal(typeof api.health, 'function');
});
