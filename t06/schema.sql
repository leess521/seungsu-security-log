-- ALEPH T06 카테고리 퀴즈 복습 · Cloudflare D1 (SQLite) 스키마
-- 계획 / 복습 세트 / 한 기록 / 회고 / 운동 체크를 나눠 저장한다.
-- 1) 최초 계획은 initial_* 컬럼에 고정하고 트리거로 변조를 막는다.
-- 2) 세트 완료 기록은 활성 기록 부분 유니크 인덱스로 중복을 막는다.
-- 3) 세트를 삭제해도 한 기록은 제목과 카테고리 스냅샷으로 근거가 남는다.
-- 적용: wrangler d1 migrations apply t06-plan-do-see --remote
-- 또는: wrangler d1 execute t06-plan-do-see --remote --file=schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_state (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS plans (
  id             TEXT PRIMARY KEY,
  title          TEXT NOT NULL,
  cat            TEXT NOT NULL,
  count          INTEGER NOT NULL CHECK (count > 0),
  target         INTEGER NOT NULL CHECK (target BETWEEN 0 AND 100),
  note           TEXT NOT NULL DEFAULT '',
  -- 최초 계획. INSERT 때만 쓰고 이후 UPDATE 대상에서 제외한다.
  initial_title  TEXT NOT NULL,
  initial_cat    TEXT NOT NULL,
  initial_count  INTEGER NOT NULL CHECK (initial_count > 0),
  initial_target INTEGER NOT NULL CHECK (initial_target BETWEEN 0 AND 100),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TRIGGER IF NOT EXISTS plans_initial_write_once
BEFORE UPDATE OF initial_title, initial_cat, initial_count, initial_target ON plans
BEGIN
  SELECT RAISE(ABORT, 'initial plan is write-once');
END;

CREATE TABLE IF NOT EXISTS review_sets (
  id         TEXT PRIMARY KEY,
  plan_id    TEXT NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  cat        TEXT NOT NULL,
  item_ids   TEXT NOT NULL DEFAULT '[]',   -- JSON 배열
  status     TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'doing', 'done')),
  fixed_key  TEXT,
  created_ms INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sets_plan ON review_sets(plan_id, created_ms DESC);

CREATE TABLE IF NOT EXISTS set_progress (
  set_id        TEXT PRIMARY KEY REFERENCES review_sets(id) ON DELETE CASCADE,
  idx           INTEGER NOT NULL DEFAULT 0,
  answers       TEXT NOT NULL DEFAULT '{}',  -- JSON 객체
  blocked       TEXT NOT NULL DEFAULT '[]',  -- JSON 배열, 막힌 이유 포함
  started_at_ms INTEGER,
  flipped       INTEGER NOT NULL DEFAULT 0
);

-- 한 기록. 세트나 계획이 삭제돼도 스냅샷으로 근거가 남는다.
CREATE TABLE IF NOT EXISTS records (
  id             TEXT PRIMARY KEY,
  set_id         TEXT REFERENCES review_sets(id) ON DELETE SET NULL,
  plan_id        TEXT REFERENCES plans(id) ON DELETE SET NULL,
  title_snapshot TEXT NOT NULL,
  cat_snapshot   TEXT NOT NULL,
  started_at_ms  INTEGER NOT NULL,
  finished_at_ms INTEGER NOT NULL,
  duration_sec   INTEGER NOT NULL DEFAULT 0 CHECK (duration_sec >= 0),
  correct        INTEGER NOT NULL DEFAULT 0 CHECK (correct >= 0),
  total          INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0),
  wrong_ids      TEXT NOT NULL DEFAULT '[]',
  answers        TEXT NOT NULL DEFAULT '{}',
  blocked        TEXT NOT NULL DEFAULT '[]',
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'reverted'))
);
CREATE INDEX IF NOT EXISTS idx_records_finished ON records(finished_at_ms DESC);

-- 완료 중복 방지의 마지막 방어선. 세트 하나에 활성 완료 기록은 최대 1건.
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_record_per_set
  ON records(set_id)
  WHERE status = 'active' AND set_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS exercise_todos (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
  done_at_ms INTEGER,
  checks     TEXT NOT NULL DEFAULT '{}',  -- JSON 객체, 보조운동 세부 체크
  sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS todo_records (
  id             TEXT PRIMARY KEY,
  todo_id        TEXT NOT NULL,
  title_snapshot TEXT NOT NULL,
  finished_at_ms INTEGER NOT NULL,
  record_date    TEXT NOT NULL,           -- YYYY-MM-DD, Asia/Seoul 기준
  UNIQUE (todo_id, record_date)
);

CREATE TABLE IF NOT EXISTS reviews (
  id                   TEXT PRIMARY KEY,
  plan_id              TEXT REFERENCES plans(id) ON DELETE SET NULL,
  improvement          TEXT NOT NULL,
  carried_to_plan_id   TEXT REFERENCES plans(id) ON DELETE SET NULL,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

INSERT OR IGNORE INTO exercise_todos (id, title, sort) VALUES
  ('jiujitsu', '주짓수 수업 듣기', 1),
  ('assist', '보조운동', 2),
  ('stretch', '아침 스트레칭 10분', 3);
