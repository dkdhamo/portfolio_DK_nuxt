-- For review. Adds two empty tables and changes nothing that exists. Safe to run more than once.
-- Until it runs the site works as before. Hiding entries and uploading a resume ask for it.

-- Skills, experience entries and highlights that are kept but not shown.
CREATE TABLE IF NOT EXISTS studio_hidden (
  kind TEXT NOT NULL,
  entry INTEGER NOT NULL,
  PRIMARY KEY (kind, entry)
);
-- Uploaded resume PDFs.
CREATE TABLE IF NOT EXISTS studio_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  bytes BLOB NOT NULL,
  size INTEGER NOT NULL,
  created INTEGER NOT NULL
);
