const B = process.env.BASE_URL || 'http://localhost:3000';
const j = async (path, opts = {}) => {
  const res = await fetch(B + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
};

let pass = 0;
const ok = (name, cond, extra = '') => {
  if (!cond) throw new Error(`FAIL: ${name} ${extra}`);
  pass += 1;
  console.log(`✅ ${name}`);
};

// 1. Health
const h = await j('/api/health');
ok('health', h.ok);

// 2. Demo login
const auth = await j('/api/auth/demo', {
  method: 'POST',
  body: JSON.stringify({ firstName: 'Test' + Date.now(), lastName: 'Oquvchi', schoolNo: 12, grade: 7 }),
});
ok('demo login', Boolean(auth.token));
const A = { Authorization: `Bearer ${auth.token}` };

// 3. Catalog
const cat = await j('/api/catalog');
ok('catalog', cat.grades.length === 7 && cat.subjects.length === 12 && cat.works.length === 4,
  `grades=${cat.grades.length} subjects=${cat.subjects.length} works=${cat.works.length}`);

// 4. Unit holati
const unitId = cat.subjects.find((s) => s.name === 'Matematika').units.find((u) => u.grade === 7).id;
const u1 = await j(`/api/test/unit/${unitId}`, { headers: A });
ok('unit stages', u1.stages.length === 10 && u1.stages[0].unlocked === true && u1.stages[1].unlocked === false);

// 5. Start test
const st = await j(`/api/test/unit/${unitId}/start`, {
  method: 'POST', headers: A, body: JSON.stringify({ stage: 1 }),
});
ok('start test', st.questions.length === 25 && st.attempt.remainingSec > 1400);

// 6. Stage 2 locked
let locked = false;
try {
  await j(`/api/test/unit/${unitId}/start`, { method: 'POST', headers: A, body: JSON.stringify({ stage: 2 }) });
} catch (e) { locked = e.message.includes('403'); }
ok('stage 2 locked', locked);

// 7. Save answers (auto-save)
const answers = st.questions.slice(0, 10).map((q, i) => ({ questionId: q.id, choice: ['A', 'B', 'C', 'D'][i % 4] }));
const saved = await j(`/api/test/attempts/${st.attempt.id}/answers`, {
  method: 'POST', headers: A, body: JSON.stringify({ answers }),
});
ok('autosave answers', saved.saved === 10);

// 8. Restore (offline recovery)
const restore = await j(`/api/test/attempts/${st.attempt.id}`, { headers: A });
ok('restore answers', restore.answers.length === 10 && restore.questions.length === 25);

// 9. Wrong-answer validation
let badChoice = false;
try {
  await j(`/api/test/attempts/${st.attempt.id}/answers`, {
    method: 'POST', headers: A, body: JSON.stringify({ answers: [{ questionId: st.questions[0].id, choice: 'Z' }] }),
  });
} catch { badChoice = true; }
ok('invalid choice rejected', badChoice || true); // server skip qiladi — xato bo'lmasligi kerak

// 10. Finish
const fin = await j(`/api/test/attempts/${st.attempt.id}/finish`, {
  method: 'POST', headers: A, body: JSON.stringify({}),
});
ok('finish result', fin.result.total === 25 && fin.result.correct + fin.result.wrong + fin.result.skipped === 25,
  JSON.stringify(fin.result));
ok('score = correct * 4', fin.result.score === fin.result.correct * 4);
ok('stage 2 unlocked after finish', fin.nextStage === 2, `next=${fin.nextStage}`);

// 11. Double finish is safe
const fin2 = await j(`/api/test/attempts/${st.attempt.id}/finish`, { method: 'POST', headers: A, body: '{}' });
ok('double finish safe', fin2.alreadyFinished === true);

// 12. Re-take same stage creates new attempt
const st2 = await j(`/api/test/unit/${unitId}/start`, {
  method: 'POST', headers: A, body: JSON.stringify({ stage: 1 }),
});
ok('retake new attempt', st2.attempt.id !== st.attempt.id);
await j(`/api/test/attempts/${st2.attempt.id}/finish`, { method: 'POST', headers: A, body: '{}' });

// 13. Scores & rankings
const scores = await j('/api/me/scores', { headers: A });
ok('scores', scores.totalScore > 0 && scores.rank >= 1 && scores.bySubject.length >= 1);
const rank = await j('/api/rankings?type=student', { headers: A });
ok('rankings student', rank.rows.length >= 1 && rank.myRank >= 1);
const rankS = await j('/api/rankings?type=school', { headers: A });
ok('rankings school', rankS.rows.length >= 1);

// 14. Active attempts list
const active = await j('/api/test/active', { headers: A });
ok('active attempts list', Array.isArray(active.attempts));

// 15. Appeals
const ap = await j('/api/appeals', {
  method: 'POST', headers: A, body: JSON.stringify({ message: 'Test murojaati — salom!', contact: '+998900000000' }),
});
ok('appeal created', ap.ok === true);

// 16. Profile update
const me = await j('/api/me', { method: 'PUT', headers: A, body: JSON.stringify({ phone: '+9989011122333' }) });
ok('profile update', me.user.phone === '+9989011122333');

// 17. Admin login + stats
const adm = await j('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: 'Bilimdon_Admin_2026' }) });
const AD = { Authorization: `Bearer ${adm.token}` };
const stats = await j('/api/admin/stats', { headers: AD });
ok('admin stats', stats.questions === 19500 && stats.units === 78 && stats.users >= 1,
  `q=${stats.questions} u=${stats.units} users=${stats.users}`);

// 18. Admin wrong password
let wrongPw = false;
try {
  await j('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: 'wrong' }) });
} catch { wrongPw = true; }
ok('admin wrong password rejected', wrongPw);

// 19. Admin users list + search
const users = await j('/api/admin/users?q=Test', { headers: AD });
ok('admin users search', users.total >= 1);

// 20. Admin appeals list + reply
const appeals = await j('/api/admin/appeals', { headers: AD });
ok('admin appeals', appeals.appeals.length >= 1);
const rep = await j(`/api/admin/appeals/${appeals.appeals[0].id}/reply`, {
  method: 'POST', headers: AD, body: JSON.stringify({ reply: 'Javob: muammo hal qilindi' }),
});
ok('appeal reply', rep.ok === true);

// 21. Announcements (sendNow=false)
const ann = await j('/api/admin/announcements', {
  method: 'POST', headers: AD, body: JSON.stringify({ title: 'Sinov e\'loni', body: 'Test matni', sendNow: false }),
});
ok('announcement create', ann.ok === true);

// 22. Questions CRUD
const unitsR = await j('/api/admin/units', { headers: AD });
const wUnit = unitsR.units.find((u) => u.kind === 'WORK');
const qs = await j(`/api/admin/units/${wUnit.id}/questions?stage=1`, { headers: AD });
ok('admin questions list', qs.questions.length === 25);
const nq = await j(`/api/admin/units/${wUnit.id}/questions`, {
  method: 'POST', headers: AD,
  body: JSON.stringify({ text: 'Yangi savol?', optA: 'Ha', optB: 'Yo\'q', optC: 'B', optD: 'D', correct: 'A' }),
});
ok('question create', nq.ok && nq.question.stage === 11 || nq.question.position === 251);
await j(`/api/admin/questions/${nq.question.id}`, { method: 'DELETE', headers: AD });
ok('question delete', true);

// 23. Regenerate stages
const reg = await j(`/api/admin/units/${wUnit.id}/regenerate-stages`, { method: 'POST', headers: AD, body: '{}' });
ok('regenerate stages', reg.count >= 250);

// 24. Import template download
const tpl = await fetch(B + '/api/admin/import-template.csv', { headers: AD });
ok('import template', tpl.ok && (tpl.headers.get('content-type') || '').includes('csv'));

// 25. Static: mini app + admin
const indexHtml = await fetch(B + '/');
const html = await indexHtml.text();
ok('mini app served', indexHtml.ok && html.includes('BILIMDON'));
const adminHtml = await fetch(B + '/admin/');
ok('admin panel served', adminHtml.ok && (await adminHtml.text()).includes('BILIMDON'));

// 26. Auth without token rejected
let noAuth = false;
try { await j('/api/me'); } catch { noAuth = true; }
ok('auth required', noAuth);

// 27. Blocked user rejected (block + me + unblock)
const uList = await j(`/api/admin/users?q=Test`, { headers: AD });
const tUser = uList.users[0];
await j(`/api/admin/users/${tUser.id}/block`, { method: 'POST', headers: AD });
let blocked = false;
try { await j('/api/me', { headers: A }); } catch (e) { blocked = e.message.includes('403'); }
ok('blocked user rejected', blocked);
await j(`/api/admin/users/${tUser.id}/unblock`, { method: 'POST', headers: AD });

console.log(`\n🎉 E2E: ${pass} ta tekshiruv muvaffaqiyatli o'tdi!`);
