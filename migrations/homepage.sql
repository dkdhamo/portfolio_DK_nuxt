CREATE TABLE IF NOT EXISTS homepage_versions (
  revision INTEGER PRIMARY KEY,
  content TEXT NOT NULL,
  author TEXT NOT NULL,
  published INTEGER NOT NULL
);
