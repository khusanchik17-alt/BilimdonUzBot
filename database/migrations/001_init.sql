-- ============================================================
-- BILIMDON — 001: boshlang'ich sxema (PostgreSQL)
-- Prisma schema bilan mos kelishi shart (backend/prisma/schema.prisma)
-- Ishga tushirish: npm run db:migrate  (yoki node database/migrations/run.mjs)
-- ============================================================

CREATE TABLE IF NOT EXISTS "User" (
  "id"          SERIAL PRIMARY KEY,
  "telegramId"  TEXT UNIQUE,
  "firstName"   TEXT NOT NULL,
  "lastName"    TEXT NOT NULL,
  "phone"       TEXT NOT NULL DEFAULT '',
  "schoolNo"    INTEGER NOT NULL DEFAULT 0,
  "grade"       INTEGER NOT NULL DEFAULT 0,
  "username"    TEXT,
  "photoUrl"    TEXT,
  "registered"  BOOLEAN NOT NULL DEFAULT FALSE,
  "isBlocked"   BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Subject" (
  "id"        SERIAL PRIMARY KEY,
  "name"      TEXT NOT NULL,
  "slug"      TEXT NOT NULL UNIQUE,
  "grades"    INTEGER[] NOT NULL DEFAULT '{}',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Work" (
  "id"          SERIAL PRIMARY KEY,
  "title"       TEXT NOT NULL,
  "slug"        TEXT NOT NULL UNIQUE,
  "author"      TEXT NOT NULL DEFAULT '',
  "description" TEXT NOT NULL DEFAULT '',
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "TestUnit" (
  "id"        SERIAL PRIMARY KEY,
  "kind"      TEXT NOT NULL,
  "subjectId" INTEGER REFERENCES "Subject"("id") ON DELETE CASCADE,
  "grade"     INTEGER,
  "workId"    INTEGER REFERENCES "Work"("id") ON DELETE CASCADE,
  "title"     TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "TestUnit_subjectId_grade_key" ON "TestUnit"("subjectId", "grade");
CREATE UNIQUE INDEX IF NOT EXISTS "TestUnit_workId_key" ON "TestUnit"("workId");
CREATE INDEX IF NOT EXISTS "TestUnit_kind_idx" ON "TestUnit"("kind");

CREATE TABLE IF NOT EXISTS "Question" (
  "id"          SERIAL PRIMARY KEY,
  "unitId"      INTEGER NOT NULL REFERENCES "TestUnit"("id") ON DELETE CASCADE,
  "stage"       INTEGER NOT NULL,
  "position"    INTEGER NOT NULL,
  "text"        TEXT NOT NULL,
  "optA"        TEXT NOT NULL,
  "optB"        TEXT NOT NULL,
  "optC"        TEXT NOT NULL,
  "optD"        TEXT NOT NULL,
  "correct"     TEXT NOT NULL,
  "explanation" TEXT NOT NULL DEFAULT '',
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "Question_unitId_position_key" ON "Question"("unitId", "position");
CREATE INDEX IF NOT EXISTS "Question_unitId_stage_idx" ON "Question"("unitId", "stage");

CREATE TABLE IF NOT EXISTS "Attempt" (
  "id"           TEXT PRIMARY KEY,
  "userId"       INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "unitId"       INTEGER NOT NULL REFERENCES "TestUnit"("id") ON DELETE CASCADE,
  "stage"        INTEGER NOT NULL,
  "status"       TEXT NOT NULL DEFAULT 'ACTIVE',
  "startedAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt"    TIMESTAMP(3) NOT NULL,
  "finishedAt"   TIMESTAMP(3),
  "timeUp"       BOOLEAN NOT NULL DEFAULT FALSE,
  "correct"      INTEGER NOT NULL DEFAULT 0,
  "wrong"        INTEGER NOT NULL DEFAULT 0,
  "skipped"      INTEGER NOT NULL DEFAULT 0,
  "score"        INTEGER NOT NULL DEFAULT 0,
  "timeSpentSec" INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS "Attempt_userId_unitId_status_idx" ON "Attempt"("userId", "unitId", "status");
CREATE INDEX IF NOT EXISTS "Attempt_unitId_status_idx" ON "Attempt"("unitId", "status");

CREATE TABLE IF NOT EXISTS "AttemptAnswer" (
  "attemptId"   TEXT NOT NULL REFERENCES "Attempt"("id") ON DELETE CASCADE,
  "questionId"  INTEGER NOT NULL REFERENCES "Question"("id") ON DELETE CASCADE,
  "choice"      TEXT NOT NULL,
  "answeredAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("attemptId", "questionId")
);

CREATE INDEX IF NOT EXISTS "AttemptAnswer_attemptId_idx" ON "AttemptAnswer"("attemptId");

CREATE TABLE IF NOT EXISTS "Appeal" (
  "id"        SERIAL PRIMARY KEY,
  "userId"    INTEGER REFERENCES "User"("id") ON DELETE SET NULL,
  "name"      TEXT NOT NULL DEFAULT '',
  "contact"   TEXT NOT NULL DEFAULT '',
  "message"   TEXT NOT NULL,
  "source"    TEXT NOT NULL DEFAULT 'app',
  "status"    TEXT NOT NULL DEFAULT 'new',
  "reply"     TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Announcement" (
  "id"          SERIAL PRIMARY KEY,
  "title"       TEXT NOT NULL,
  "body"        TEXT NOT NULL,
  "scheduledAt" TIMESTAMP(3),
  "sentAt"      TIMESTAMP(3),
  "status"      TEXT NOT NULL DEFAULT 'draft',
  "total"       INTEGER NOT NULL DEFAULT 0,
  "delivered"   INTEGER NOT NULL DEFAULT 0,
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Setting" (
  "key"   TEXT PRIMARY KEY,
  "value" TEXT NOT NULL
);
