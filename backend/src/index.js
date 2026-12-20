import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { disconnectDb } from './db.js';

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import catalogRoutes from './routes/catalog.js';
import testRoutes from './routes/tests.js';
import resultRoutes from './routes/results.js';
import appealRoutes from './routes/appeals.js';
import adminRoutes, { processScheduledAnnouncements } from './routes/admin.js';
import adminContentRoutes from './routes/adminContent.js';
import internalRoutes from './routes/internal.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

// Uzilishlarni qayta ishlash: bitta so'rov xatosi serverni o'ldirmasin
process.on('unhandledRejection', (err) => {
  console.error('[server] handle qilinmagan rejection:', err?.message || err);
});
process.on('uncaughtException', (err) => {
  console.error('[server] uncaught exception:', err?.message || err);
});

const app = express();

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((s) => s.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

// ---------- API ----------
app.get('/api/health', (req, res) => {
  res.json({ ok: true, name: 'BILIMDON API', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api', userRoutes); // /api/me, /api/me/scores, /api/me/attempts
app.use('/api/catalog', catalogRoutes);
app.use('/api/test', testRoutes);
app.use('/api/rankings', resultRoutes);
app.use('/api/appeals', appealRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin', adminContentRoutes);
app.use('/internal', internalRoutes);

// ---------- Statik fayllar (Mini App + Admin panel) ----------
function spaStatic(mount, distDir) {
  if (!fs.existsSync(distDir)) return;
  app.use(
    mount,
    express.static(distDir, {
      index: false,
      maxAge: config.nodeEnv === 'production' ? '1h' : 0,
    }),
  );
  app.get(`${mount}/*`, (req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const frontendDist = path.join(rootDir, 'frontend', 'dist');
const adminDist = path.join(rootDir, 'admin-panel', 'dist');

// Admin panel — /admin
spaStatic('/admin', adminDist);

// Mini App — ildiz
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist, { index: false, maxAge: config.nodeEnv === 'production' ? '1h' : 0 }));
  app.get('/', (req, res) => res.sendFile(path.join(frontendDist, 'index.html')));
  app.get(/^\/(?!api|admin|internal).*/, (req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// ---------- Xatoliklarni qayta ishlash ----------
app.use((err, req, res, next) => {
  console.error('[server]', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ error: 'Server xatosi' });
});

// ---------- Ishga tushirish ----------
const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(`✅ BILIMDON API http://0.0.0.0:${config.port} portida ishga tushdi`);
  console.log(`   Mini App:    ${config.webAppUrl}`);
  console.log(`   Admin panel: ${config.webAppUrl}/admin`);
  console.log(`   Demo rejim:  ${config.allowDemoLogin ? 'yoqilgan' : 'o\'chirilgan'}`);
  if (!config.botToken) console.log('   ⚠️  TELEGRAM_BOT_TOKEN sozlanmagan — initData tekshiruvi ishlamaydi');
});

// Rejalanlashtirilgan e'lonlar — har daqiqada
const scheduler = setInterval(() => {
  processScheduledAnnouncements().catch((e) => console.error('[scheduler]', e.message));
}, 60 * 1000);

async function shutdown() {
  clearInterval(scheduler);
  server.close();
  await disconnectDb();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
