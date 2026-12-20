#!/usr/bin/env node
/**
 * Lokal ishlab chiqish uchun zerar-qura PostgreSQL (PGLite + TCP socket).
 * Docker'siz ishlaydi:  npm run dev:db
 * DATABASE_URL=postgresql://postgres@127.0.0.1:5433/postgres
 * Ma'lumotlar database/pglite/ papkasida saqlanadi (Git'ga kirmaydi).
 */
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '../pglite');
const port = parseInt(process.env.DEV_DB_PORT || '5433', 10);

fs.mkdirSync(dataDir, { recursive: true });

const db = await PGlite.create({ dataDir });
const server = new PGLiteSocketServer({
  db,
  port,
  host: '127.0.0.1',
  // Prisma pool bir vaqtning o'zida bir nechta ulanish ochadi —
  // multiplexer orqali parallel ulanishlarni qo'llab-quvvatlash
  maxConnections: parseInt(process.env.DEV_DB_MAX_CONN || '8', 10),
});
await server.start();

console.log(`🗄  PGLite dev bazasi tayyor: postgresql://postgres@127.0.0.1:${port}/postgres`);
console.log(`   .env ichida: DATABASE_URL=postgresql://postgres@127.0.0.1:${port}/postgres`);
console.log('   To\'xtatish: Ctrl+C');

process.on('SIGINT', async () => {
  await server.stop();
  await db.close();
  process.exit(0);
});
