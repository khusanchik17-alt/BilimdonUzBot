#!/usr/bin/env node
/**
 * Migratsiyalarni PostgreSQL ga qo'llaydi (prisma migrate'siz, to'g'ridan-to'g'ri SQL).
 * Ishlatish:  node database/migrations/run.mjs
 * DATABASE_URL .env faylida bo'lishi kerak.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
// 'pg' va 'dotenv' backend node_modulesidan olinadi
const require = createRequire(path.join(repoRoot, 'backend', 'package.json'));
const pg = require('pg');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('❌ DATABASE_URL topilmadi (.env faylini yarating: cp .env.example .env)');
  process.exit(1);
}

async function main() {
  const client = new pg.Client({ connectionString: DATABASE_URL });
  await client.connect();
  await client.query(`
    CREATE TABLE IF NOT EXISTS "_migrations" (
      name TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const files = fs.readdirSync(__dirname).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    const { rows } = await client.query('SELECT 1 FROM "_migrations" WHERE name = $1', [file]);
    if (rows.length) {
      console.log(`⏭  ${file} (allaqachon qo'llangan)`);
      continue;
    }
    const sql = fs.readFileSync(path.join(__dirname, file), 'utf8');
    console.log(`🔄 ${file} qo'llanmoqda...`);
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO "_migrations"(name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`✅ ${file} muvaffaqiyatli qo'llandi`);
    } catch (err) {
      await client.query('ROLLBACK');
      console.error(`❌ ${file} xatosi:`, err.message);
      await client.end();
      process.exit(1);
    }
  }
  await client.end();
  console.log('🎉 Barcha migratsiyalar yakunlandi');
}

main().catch((err) => {
  console.error('❌ Migratsiya xatosi:', err.message);
  process.exit(1);
});
