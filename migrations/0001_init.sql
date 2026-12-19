-- PANKAJ JYOTI SPORTS ACADEMY — Cloudflare D1 (SQLite) schema + seed data
-- Apply with:  npx wrangler d1 execute pankaj-jyoti-db --remote --file=./schema.sql
-- (Local dev:  npx wrangler d1 execute pankaj-jyoti-db --local  --file=./schema.sql)
-- This file is also copied as migrations/0001_init.sql for `wrangler d1 migrations apply`.

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- site content
-- One row per editable piece of website text. The Admin Panel "Edit Website"
-- tab reads/writes these rows; the public site reads them on every load.
CREATE TABLE IF NOT EXISTS site_content (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- ------------------------------------------------------------------ programs
CREATE TABLE IF NOT EXISTS programs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  tag         TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  is_main     INTEGER NOT NULL DEFAULT 0,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------- classes
CREATE TABLE IF NOT EXISTS classes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  batch       TEXT NOT NULL,
  days        TEXT NOT NULL,
  time        TEXT NOT NULL,
  covers      TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ----------------------------------------------------------------- fee plans
CREATE TABLE IF NOT EXISTS fee_plans (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  price       INTEGER NOT NULL,
  badge       TEXT NOT NULL DEFAULT '',
  features    TEXT NOT NULL DEFAULT '',  -- one feature per line
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------- coaches
CREATE TABLE IF NOT EXISTS coaches (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT '',
  bio         TEXT NOT NULL DEFAULT '',
  photo_url   TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- --------------------------------------------------------------- tournaments
CREATE TABLE IF NOT EXISTS tournaments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  event_date  TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'Open',  -- Open / Coming Soon / Closed
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- -------------------------------------------------------------------- events
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  event_date  TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------ products
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price       INTEGER NOT NULL,
  photo_url   TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------ gallery photos
-- image_url is either /assets/gallery-N.jpg or a data: URL uploaded by admin.
-- (Large photos: keep uploads under ~1 MB. Real Google Drive auto-sync needs
-- the academy's Google sign-in and is NOT part of this free setup — see README.)
CREATE TABLE IF NOT EXISTS gallery_photos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  caption     TEXT NOT NULL DEFAULT '',
  image_url   TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------------ students
CREATE TABLE IF NOT EXISTS students (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  age           INTEGER,
  phone         TEXT NOT NULL,
  whatsapp      TEXT NOT NULL DEFAULT '',
  program       TEXT NOT NULL DEFAULT '',
  batch         TEXT NOT NULL DEFAULT '',
  fee_plan      TEXT NOT NULL DEFAULT '',
  belt          TEXT NOT NULL DEFAULT 'White',
  fee_status    TEXT NOT NULL DEFAULT 'Pending',  -- Paid / Pending / Overdue
  attendance    INTEGER NOT NULL DEFAULT 0,       -- percent 0-100
  certificate_ready INTEGER NOT NULL DEFAULT 0,
  login_code    TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------- admissions
-- Every Admission Form submit lands here AND opens WhatsApp for the visitor.
CREATE TABLE IF NOT EXISTS admissions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  age           INTEGER,
  phone         TEXT NOT NULL,
  batch         TEXT NOT NULL DEFAULT '',
  program       TEXT NOT NULL DEFAULT '',
  fee_plan      TEXT NOT NULL DEFAULT '',
  tournament_id INTEGER,
  message       TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'New',  -- New / Contacted / Enrolled / Rejected
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------------ payments
CREATE TABLE IF NOT EXISTS payments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id  INTEGER,
  amount      INTEGER NOT NULL,
  method      TEXT NOT NULL DEFAULT 'UPI',  -- UPI / Cash / Bank
  note        TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES students(id)
);

-- ------------------------------------------------- tournament registrations
CREATE TABLE IF NOT EXISTS tournament_registrations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  tournament_id INTEGER NOT NULL,
  name          TEXT NOT NULL,
  age           INTEGER,
  phone         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'Pending',  -- Pending / Approved / Rejected
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tournament_id) REFERENCES tournaments(id)
);

-- -------------------------------------------------------------------- orders
CREATE TABLE IF NOT EXISTS orders (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id  INTEGER,
  product_name TEXT NOT NULL,
  buyer_name  TEXT NOT NULL DEFAULT '',
  buyer_phone TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'New',  -- New / Confirmed / Delivered / Cancelled
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

-- ================================================================ SEED DATA
-- Site content (edit all of this from Admin Panel > Edit Website).
INSERT OR IGNORE INTO site_content (key, value) VALUES
  ('academy_name', 'Pankaj Jyoti Sports Academy'),
  ('tagline_en', 'Train hard. Play together. Win together.'),
  ('tagline_hi', 'Mehnat karo. Milkar khelo. Milkar jeeto.'),
  ('motto', 'Milkar Khelo, Milkar Jeeto'),
  ('hero_subtitle', 'Pankaj Jyoti Sports Academy gives children, teens and adults proper coaching in Pencak Silat and other sports — discipline, fitness, self-defence and a real path from the training mat to state and national tournaments.'),
  ('about_text', 'Pankaj Jyoti Sports Academy was started with one simple belief — every child who trains with discipline can go far. Our motto, written on our crest, is “Milkar Khelo, Milkar Jeeto” — play together, win together. Students learn technique step by step, from basic stances and fitness to belt gradings and full tournament preparation, in a safe and respectful training environment.'),
  ('mission_text', 'Build strong, disciplined and confident players who represent their academy, district and state with pride.'),
  ('phone', '+91 75496 66780'),
  ('whatsapp', '917549666780'),
  ('email', 'asdfgaadil7549@gmail.com'),
  ('address', ''),
  ('city', ''),
  ('hours', 'Morning: 6:00 – 7:00 AM · Evening: 4:00 – 8:00 PM, Monday to Saturday. Sunday: tournament team practice only.'),
  ('upi_id', ''),
  ('admin_password_hash', '');

INSERT OR IGNORE INTO programs (id, name, tag, description, is_main, sort_order) VALUES
  (1, 'Pencak Silat', 'MAIN PROGRAM', 'The traditional martial art of Southeast Asia — jurus (forms), tanding (sparring), self-defence and artistic categories. Belt grading from beginner to advanced, with full preparation for official championships.', 1, 1),
  (2, 'Martial Arts & Self-Defence', 'MARTIAL ARTS', 'Striking, blocking, kicks and practical self-defence for real situations. Special self-defence batches for girls and women.', 0, 2),
  (3, 'Kids Fitness & Games', 'KIDS 5–12', 'Fun-first training for young children — balance, flexibility, basic moves and team games that build discipline without pressure.', 0, 3),
  (4, 'Fitness & Weight Training', 'ALL AGES', 'Strength, stamina and agility training for players and fitness batches — morning and evening slots for students and working adults.', 0, 4);

INSERT OR IGNORE INTO classes (id, batch, days, time, covers, sort_order) VALUES
  (1, 'Kids (5–12 years)', 'Mon · Wed · Fri', '4:00 – 5:00 PM', 'Basics, fitness games, first belt', 1),
  (2, 'Teens (13–18 years)', 'Tue · Thu · Sat', '5:00 – 6:30 PM', 'Technique, sparring, belt grading', 2),
  (3, 'Adults (18+)', 'Mon – Sat', '6:30 – 8:00 PM', 'Advanced Silat, self-defence, fitness', 3),
  (4, 'Morning Fitness (All ages)', 'Mon – Sat', '6:00 – 7:00 AM', 'Strength, stamina, agility', 4),
  (5, 'Tournament Team', 'Sat · Sun', '8:00 – 10:00 AM', 'Competition practice, match strategy', 5);

INSERT OR IGNORE INTO fee_plans (id, name, price, badge, features, sort_order) VALUES
  (1, 'Beginner', 1500, '', '3 classes per week
Basics + fitness training
First belt grading included', 1),
  (2, 'Standard', 2500, 'MOST JOINED', '5 classes per week
Technique + sparring practice
All belt gradings included
In-house competition entry', 2),
  (3, 'Pro', 3500, '', 'Daily training + morning fitness
Tournament team selection prep
Personal coach attention
Diet & recovery guidance', 3);

INSERT OR IGNORE INTO coaches (id, name, role, bio, photo_url, sort_order) VALUES
  (1, 'Head Coach', 'Head Coach — Pencak Silat', 'Leads all Silat batches, belt gradings and the academy''s tournament team. Every student''s progress is tracked personally. Coach name and photo can be updated from Admin Panel → Coaches.', '', 1),
  (2, 'Assistant Coach', 'Assistant Coach — Kids Batch', 'Runs the kids and beginner batches — basic stances, fitness games and first belt preparation in a friendly way.', '', 2),
  (3, 'Fitness Coach', 'Fitness Coach', 'Strength, stamina and agility sessions for players and fitness batches, plus diet and recovery guidance for tournament players.', '', 3);

INSERT OR IGNORE INTO tournaments (id, name, category, description, event_date, status, sort_order) VALUES
  (1, 'Regional Pencak Silat Championship', 'CHAMPIONSHIP', 'Tanding and Jurus categories for teens and adults. Academy team selection happens in class.', '', 'Open', 1),
  (2, 'Youth Cup — Kids & Juniors', 'YOUTH CUP', 'A friendly first competition for young students — forms, basics and fitness events with medals for all categories.', '', 'Open', 2),
  (3, 'Belt Grading & Workshop', 'BELT TEST', 'Quarterly belt test and technique workshop at the academy. Open to all enrolled students.', '', 'Open', 3);

INSERT OR IGNORE INTO events (id, title, event_date, description, sort_order) VALUES
  (1, 'District Championship — team selection in class', '', 'Academy team selection for the district championship happens during regular classes.', 1),
  (2, 'Quarterly Belt Grading Camp', '', 'Belt test and technique workshop for all enrolled students.', 2);

INSERT OR IGNORE INTO products (id, name, category, description, price, photo_url, sort_order) VALUES
  (1, 'Silat Uniform Set', 'UNIFORM', 'Black academy uniform — top, trouser and sash. All sizes for kids and adults.', 1200, '', 1),
  (2, 'Grading Belt', 'BELT', 'Official colour belts for every grading level, academy approved.', 250, '', 2),
  (3, 'Protective Gear Kit', 'GEAR', 'Body protector, gloves and shin guard set for safe sparring practice.', 1800, '', 3);

INSERT OR IGNORE INTO gallery_photos (id, caption, image_url) VALUES
  (1, 'Pencak Silat Training Session', '/assets/gallery-1.jpg'),
  (2, 'Group Training on the Mat', '/assets/gallery-2.jpg'),
  (3, 'Kids Batch Practice', '/assets/gallery-3.jpg'),
  (4, 'Stance & Jurus Practice', '/assets/gallery-4.jpg'),
  (5, 'Championship Preparation', '/assets/gallery-5.jpg');
