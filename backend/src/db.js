import pg from 'pg';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { config } from './config.js';

// Tashqi Pool yaratamiz: xatolarni o'zimiz nazorat qilamiz
// (dev PGLite socket yoki production PG uzilishlari serverni o'ldirishini oldini olamiz)
const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: parseInt(process.env.DB_POOL_MAX || '5', 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});
pool.on('error', (err) => {
  console.error('[pg-pool] bo\'sh connection xatosi (e\'tiborsiz):', err.message);
});

const adapter = new PrismaPg(pool, {
  onPoolError: (err) => console.error('[prisma-pg] pool xatosi:', err.message),
});

export const prisma = new PrismaClient({ adapter });

export async function disconnectDb() {
  await prisma.$disconnect();
  await pool.end().catch(() => {});
}

export default prisma;
