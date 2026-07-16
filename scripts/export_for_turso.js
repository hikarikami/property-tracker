#!/usr/bin/env node
// One-time helper: produces a copy of data/properties.db in WAL journal
// mode, which `turso db create --from-file` requires of its source file.
//
// db.js intentionally runs the live database in MEMORY journal mode (see
// the comment in server/db.js) because WAL needs proper mmap/file-locking
// support, which some synced/cloud-mounted folders don't provide reliably.
// So rather than flipping the live db into WAL mode, this script works on
// a throwaway copy instead.
//
// Usage: node scripts/export_for_turso.js
// Then:  turso db create property-tracker --from-file data/properties-turso-import.db

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SRC = path.join(__dirname, '..', 'data', 'properties.db');
const OUT = path.join(__dirname, '..', 'data', 'properties-turso-import.db');

if (!fs.existsSync(SRC)) {
  console.error(`No database found at ${SRC}`);
  process.exit(1);
}

// Clean up any previous export + its WAL/SHM sidecar files. Best-effort —
// some mounted/synced filesystems refuse to unlink a file that a SQLite
// journal touched; that's fine, copyFileSync below will just overwrite it.
for (const suffix of ['', '-wal', '-shm', '-journal']) {
  try {
    fs.rmSync(OUT + suffix, { force: true });
  } catch {
    // ignore — see comment above
  }
}

fs.copyFileSync(SRC, OUT);

const db = new DatabaseSync(OUT);
let mode;
try {
  db.exec('PRAGMA journal_mode=WAL;');
  mode = db.prepare('PRAGMA journal_mode').get().journal_mode;
} catch (e) {
  db.close();
  console.error(
    `Could not switch ${OUT} into WAL mode (${e.message}). This usually ` +
    `means the folder is on a network/synced filesystem that doesn't support ` +
    `WAL's locking requirements. Copy data/properties.db to a plain local ` +
    `folder (e.g. your Desktop) and run this script again pointed at that copy.`
  );
  process.exit(1);
}
const count = db.prepare('SELECT COUNT(*) AS c FROM properties').get().c;
db.close();

if (mode !== 'wal') {
  console.error(`Could not switch ${OUT} into WAL mode (got "${mode}").`);
  process.exit(1);
}

console.log(`Wrote ${OUT} (${count} rows, journal_mode=wal)`);
console.log('Next: turso db create property-tracker --from-file ' + OUT);
