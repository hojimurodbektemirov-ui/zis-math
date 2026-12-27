import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

/** Sxema o‘zgarishlari ketma-ket bajariladi. Eski qatorni o‘zgartirmang — ro‘yxat oxiriga yangisini qo‘shing. */
const MIGRATIONS = [
  /* sql */ `
  CREATE TABLE classes (
    id INTEGER PRIMARY KEY,
    grade INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 11),
    letter TEXT NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0
  );
  CREATE UNIQUE INDEX classes_name ON classes(grade, letter) WHERE archived = 0;
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    login TEXT NOT NULL UNIQUE COLLATE NOCASE,
    pass_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student','teacher','head','admin')),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    class_id INTEGER REFERENCES classes(id),
    must_change INTEGER NOT NULL DEFAULT 1,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX users_class ON users(class_id);
  CREATE TABLE teacher_classes (
    teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    PRIMARY KEY (teacher_id, class_id)
  ) WITHOUT ROWID;
  CREATE TABLE sessions (
    id TEXT PRIMARY KEY,               -- tokenning SHA-256 xeshi, tokenning o‘zi saqlanmaydi
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    seen_at INTEGER NOT NULL,
    ip TEXT NOT NULL
  ) WITHOUT ROWID;
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE topics (
    id TEXT PRIMARY KEY,               -- masalan M1-05
    book TEXT NOT NULL,
    num INTEGER NOT NULL,
    name TEXT NOT NULL,
    grade INTEGER NOT NULL,
    UNIQUE (book, num)
  );
  CREATE TABLE images (name TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL);
  CREATE TABLE questions (
    id TEXT PRIMARY KEY,               -- masalan M1-05-A-012
    topic_id TEXT NOT NULL REFERENCES topics(id),
    grade INTEGER NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('A','B','C')),
    -- 'choice' — 4 variantli test, 'match' — 6 variantli moslashtirish, 'open' — yozma javob
    kind TEXT NOT NULL DEFAULT 'choice',
    body TEXT NOT NULL,
    options TEXT NOT NULL,             -- JSON: variantlar matni; 'open' uchun []
    answer TEXT NOT NULL,              -- JSON: to‘g‘ri variant indeksi; 'open' uchun javob matni
    solution TEXT NOT NULL DEFAULT '',
    image TEXT REFERENCES images(name),
    lecture_ref TEXT NOT NULL,
    usage TEXT NOT NULL CHECK (usage IN ('imtihon','musobaqa','mashq')),
    status TEXT NOT NULL CHECK (status IN ('qoralama','tasdiqlangan')),
    approved_by INTEGER REFERENCES users(id),
    updated_by INTEGER REFERENCES users(id),
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX questions_pick ON questions(topic_id, level, usage, status);

  CREATE TABLE exams (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    class_id INTEGER NOT NULL REFERENCES classes(id),
    teacher_id INTEGER NOT NULL REFERENCES users(id),
    starts_at INTEGER NOT NULL,
    duration_min INTEGER NOT NULL,
    extra_min INTEGER NOT NULL DEFAULT 0,
    n_a INTEGER NOT NULL, n_b INTEGER NOT NULL, n_c INTEGER NOT NULL,
    plan TEXT NOT NULL,                -- JSON: [{topic, level, n}] — hamma variant uchun bir xil
    status TEXT NOT NULL CHECK (status IN ('scheduled','open','closed')),
    opened_at INTEGER, closed_at INTEGER,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX exams_class ON exams(class_id, status);
  CREATE TABLE exam_topics (
    exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id),
    PRIMARY KEY (exam_id, topic_id)
  ) WITHOUT ROWID;
  CREATE TABLE attempts (
    id INTEGER PRIMARY KEY,
    exam_id INTEGER NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    no INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL CHECK (status IN ('ready','active','submitted')),
    session_id TEXT,                   -- imtihon hozir qaysi kompyuterga bog‘langan
    created_at INTEGER NOT NULL,
    started_at INTEGER, ends_at INTEGER, submitted_at INTEGER,
    auto_submitted INTEGER NOT NULL DEFAULT 0,
    result_seen INTEGER NOT NULL DEFAULT 0,
    seen_at INTEGER,
    blur_count INTEGER NOT NULL DEFAULT 0,
    score INTEGER, score_override INTEGER,
    UNIQUE (exam_id, user_id, no)
  );
  CREATE INDEX attempts_user ON attempts(user_id, status);
  CREATE INDEX attempts_active ON attempts(status, ends_at);
  CREATE TABLE attempt_items (
    attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    pos INTEGER NOT NULL,
    question_id TEXT NOT NULL REFERENCES questions(id),
    topic_id TEXT NOT NULL,
    level TEXT NOT NULL,
    perm TEXT NOT NULL,                -- '2031': ekrandagi i-variant = asl perm[i]-variant
    correct INTEGER NOT NULL,          -- ekrandagi to‘g‘ri variant (0–3). Imtihon yopilguncha brauzerga yuborilmaydi
    body TEXT NOT NULL, options TEXT NOT NULL, solution TEXT NOT NULL, image TEXT, -- savolning o‘sha paytdagi nusxasi
    answer INTEGER, flagged INTEGER NOT NULL DEFAULT 0,
    changed_at INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (attempt_id, pos)
  ) WITHOUT ROWID;
  CREATE INDEX attempt_items_question ON attempt_items(question_id);
  CREATE TABLE attempt_events (
    id INTEGER PRIMARY KEY,
    attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    at INTEGER NOT NULL, kind TEXT NOT NULL, detail TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX attempt_events_attempt ON attempt_events(attempt_id);
  CREATE TABLE score_changes (
    id INTEGER PRIMARY KEY,
    attempt_id INTEGER NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
    old_score INTEGER NOT NULL, new_score INTEGER NOT NULL,
    reason TEXT NOT NULL, changed_by INTEGER NOT NULL REFERENCES users(id), at INTEGER NOT NULL
  );

  CREATE TABLE contests (
    id INTEGER PRIMARY KEY,
    code TEXT UNIQUE,                  -- faqat ochiq musobaqada
    title TEXT NOT NULL,
    teacher_id INTEGER NOT NULL REFERENCES users(id),
    class_id INTEGER NOT NULL REFERENCES classes(id),
    kind TEXT NOT NULL CHECK (kind IN ('solo','team','self')),
    status TEXT NOT NULL CHECK (status IN ('lobby','running','finished')),
    phase TEXT NOT NULL DEFAULT 'question' CHECK (phase IN ('question','reveal')),
    hold INTEGER NOT NULL DEFAULT 0,   -- 1: o‘qituvchi “to‘xtab turing” dedi, keyingi savol o‘zi ochilmaydi
    cur INTEGER NOT NULL DEFAULT 0,
    question_sec INTEGER NOT NULL, total_sec INTEGER NOT NULL,
    phase_started_at INTEGER, phase_ends_at INTEGER,
    levels TEXT NOT NULL, topics TEXT NOT NULL,
    created_at INTEGER NOT NULL, finished_at INTEGER
  );
  CREATE TABLE contest_items (
    contest_id INTEGER NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
    pos INTEGER NOT NULL, question_id TEXT NOT NULL REFERENCES questions(id),
    perm TEXT NOT NULL,
    PRIMARY KEY (contest_id, pos)
  ) WITHOUT ROWID;
  CREATE TABLE contest_players (
    contest_id INTEGER NOT NULL REFERENCES contests(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    team INTEGER, joined_at INTEGER NOT NULL,
    PRIMARY KEY (contest_id, user_id)
  ) WITHOUT ROWID;
  CREATE TABLE contest_answers (
    contest_id INTEGER NOT NULL, user_id INTEGER NOT NULL, pos INTEGER NOT NULL,
    answer INTEGER NOT NULL, correct INTEGER NOT NULL, points INTEGER NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (contest_id, user_id, pos),
    FOREIGN KEY (contest_id, user_id) REFERENCES contest_players(contest_id, user_id) ON DELETE CASCADE
  ) WITHOUT ROWID;

  CREATE TABLE mastery (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id),
    status TEXT NOT NULL CHECK (status IN ('weak','mastered')),
    source TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL,
    review_due INTEGER,
    PRIMARY KEY (user_id, topic_id)
  ) WITHOUT ROWID;
  CREATE TABLE practices (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL REFERENCES topics(id),
    kind TEXT NOT NULL CHECK (kind IN ('practice','review')),
    created_at INTEGER NOT NULL, finished_at INTEGER, correct INTEGER
  );
  CREATE INDEX practices_user ON practices(user_id, topic_id);
  CREATE TABLE practice_items (
    practice_id INTEGER NOT NULL REFERENCES practices(id) ON DELETE CASCADE,
    pos INTEGER NOT NULL, question_id TEXT NOT NULL REFERENCES questions(id),
    perm TEXT NOT NULL, answer INTEGER, correct INTEGER,
    PRIMARY KEY (practice_id, pos)
  ) WITHOUT ROWID;

  CREATE TABLE audit_log (
    id INTEGER PRIMARY KEY,
    at INTEGER NOT NULL, user_id INTEGER REFERENCES users(id),
    action TEXT NOT NULL, detail TEXT NOT NULL DEFAULT ''
  );
  `,
  /* sql */ `
  -- Yozma javobli va moslashtirish savollari (kind = 'open', 'match')
  ALTER TABLE questions ADD COLUMN auto INTEGER NOT NULL DEFAULT 1;  -- 0: javobni dastur baholay olmaydi, savol faqat “Masalalar to‘plami”da chiqadi
  ALTER TABLE practice_items ADD COLUMN typed TEXT;                  -- 'open': o‘quvchi yozgan javob; answer 1 — to‘g‘ri, 0 — xato
  CREATE INDEX questions_kind ON questions(topic_id, kind, status);
  `,
  /* sql */ `
  -- Hafta masalasi: har sinf darajasiga haftada bitta. week — dushanba 00:00 (Toshkent)
  CREATE TABLE weekly (
    week INTEGER NOT NULL, grade INTEGER NOT NULL,
    question_id TEXT NOT NULL REFERENCES questions(id),
    PRIMARY KEY (week, grade)
  ) WITHOUT ROWID;
  CREATE INDEX weekly_question ON weekly(question_id);
  CREATE TABLE weekly_answers (
    week INTEGER NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    typed TEXT NOT NULL, correct INTEGER NOT NULL, at INTEGER NOT NULL,
    PRIMARY KEY (week, user_id)
  ) WITHOUT ROWID;
  `,
]

type Param = string | number | bigint | Buffer | null
let db: Database.Database
let file = ''
let cache = new Map<string, Database.Statement>()

export function openDb(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  file = path
  cache = new Map()
  db = new Database(path)
  db.pragma('journal_mode = WAL')
  // WAL + FULL: javob “saqlandi” deyilgach, tok o‘chsa ham yo‘qolmaydi
  db.pragma('synchronous = FULL')
  db.pragma('foreign_keys = ON')
  db.pragma('busy_timeout = 5000')
  const from = db.pragma('user_version', { simple: true }) as number
  if (from > MIGRATIONS.length) throw new Error('Baza dasturning yangiroq versiyasida yaratilgan. Avval dasturni yangilang.')
  for (let v = from; v < MIGRATIONS.length; v++) {
    db.transaction(() => { db.exec(MIGRATIONS[v]); db.pragma(`user_version = ${v + 1}`) })()
  }
  return db
}
export const SCHEMA_VERSION = MIGRATIONS.length
export const dbFile = () => file
export const rawDb = () => db
export function closeDb() { cache = new Map(); if (db?.open) db.close() }

const stmt = (sql: string) => {
  let s = cache.get(sql)
  if (!s) { s = db.prepare(sql); cache.set(sql, s) }
  return s
}
export const all = <T>(sql: string, ...p: Param[]) => stmt(sql).all(...p) as T[]
export const get = <T>(sql: string, ...p: Param[]) => stmt(sql).get(...p) as T | undefined
export const run = (sql: string, ...p: Param[]) => stmt(sql).run(...p)
/** Tranzaksiya: hammasi yoziladi yoki hech biri. */
export const tx = <T>(fn: () => T): T => db.transaction(fn).immediate()
/** IN (...) uchun savol belgilari */
export const marks = (a: unknown[]) => a.map(() => '?').join(',')

export function audit(userId: number | null, action: string, detail = '') {
  run('INSERT INTO audit_log (at, user_id, action, detail) VALUES (?,?,?,?)', Date.now(), userId, action, detail)
}
