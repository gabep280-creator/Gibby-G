CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'new',
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  services TEXT NOT NULL,
  urgency TEXT NOT NULL,
  time TEXT NOT NULL,
  notes TEXT NOT NULL,
  page TEXT NOT NULL,
  emailed INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX leads_status ON leads (status, created_at);
