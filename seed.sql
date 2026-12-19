-- PANKAJ JYOTI SPORTS ACADEMY — seed data only (re-runnable, INSERT OR IGNORE).
-- Run after the tables exist:  npx wrangler d1 execute pankaj-jyoti-db --remote --file=./seed.sql
-- (Same seed block as in schema.sql / migrations/0001_init.sql.)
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
