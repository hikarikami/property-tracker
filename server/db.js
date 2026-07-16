// Data access layer for the property tracker.
//
// Talks to SQLite via @libsql/client (the official client for libSQL /
// Turso). Two modes, picked automatically from environment variables:
//
//   - No TURSO_DATABASE_URL set: opens data/properties.db as a plain local
//     file, exactly like the old node:sqlite version did. Nothing to
//     configure — `npm start` keeps working unchanged out of the box.
//   - TURSO_DATABASE_URL + TURSO_AUTH_TOKEN set: connects straight to your
//     Turso database over the network. Every read/write goes directly to
//     the cloud copy — no local file, no sync lag to reason about. See
//     README.md "Migrating to Turso" for how to create the database and
//     get those two values.
//
// Every route in server/routes/properties.js calls the functions exported
// here, never raw SQL. They're all async now (network calls under the
// hood), so every call site needs `await`.

const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { createClient } = require('@libsql/client');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'properties.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(path.join(DATA_DIR, 'images'), { recursive: true });

const TURSO_URL = process.env.TURSO_DATABASE_URL;
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN;

const client = TURSO_URL
  ? createClient({ url: TURSO_URL, authToken: TURSO_TOKEN })
  : createClient({ url: `file:${DB_PATH}` });

let ready;
// Lazily runs once, on whichever call happens first (a route, a script, or
// an explicit init() from server/index.js). Cached so repeat calls are free.
function init() {
  if (!ready) {
    ready = (async () => {
      if (!TURSO_URL) {
        // MEMORY journal mode avoids relying on filesystem lock semantics
        // that some synced/cloud-mounted folders don't fully support. Only
        // relevant in local-file mode — once talking to Turso directly,
        // there's no local journal to configure.
        await client.execute('PRAGMA journal_mode=MEMORY;');
      }
      await client.executeMultiple(fs.readFileSync(SCHEMA_PATH, 'utf8'));
      await ensureColumns();
    })();
  }
  return ready;
}

// Lightweight migration: schema.sql uses CREATE TABLE IF NOT EXISTS, so it
// won't pick up new columns on a database that already exists. Add any
// missing columns here so existing data isn't lost when the schema grows.
// Each entry is [columnName, SQL type] and must be a plain ADD COLUMN
// (no NOT NULL without a DEFAULT — SQLite can't add those after the fact).
async function ensureColumns() {
  const { rows } = await client.execute('PRAGMA table_info(properties)');
  const existing = new Set(rows.map((c) => c.name));
  const migrations = [
    ['next_inspection_at', 'TEXT'],
    ['walkability_basis', 'TEXT'],
    ['outdoor_description', 'TEXT'],
    ['pros', 'TEXT'],
    ['cons', 'TEXT'],
    ['suitability_rating', 'INTEGER'],
    ['suitability_basis', 'TEXT'],
    ['floorplan_path', 'TEXT'],
    ['is_favourite', 'INTEGER DEFAULT 0'],
    ['latitude', 'REAL'],
    ['longitude', 'REAL'],
    ['inspection_registered', 'INTEGER DEFAULT 0'],
    ['inspection_registered_at', 'TEXT'],
    ['cbd_distance_km', 'REAL'],
  ];
  for (const [name, type] of migrations) {
    if (!existing.has(name)) {
      await client.execute(`ALTER TABLE properties ADD COLUMN ${name} ${type}`);
    }
  }
}

const COLUMNS = [
  'id', 'listing_url', 'source_site',
  'street_address', 'suburb', 'state', 'postcode',
  'rental_price_weekly',
  'bedrooms', 'bathrooms', 'parking',
  'property_type', 'flooring_type', 'ac_type',
  'floor_area_sqm', 'land_area_sqm',
  'latitude', 'longitude', 'cbd_distance_km',
  'commute_minutes', 'commute_destination', 'commute_is_estimate',
  'walkability_rating', 'walkability_is_estimate', 'walkability_basis',
  'suitability_rating', 'suitability_basis',
  'next_inspection_at', 'inspection_registered', 'inspection_registered_at',
  'thumbnail_path', 'floorplan_path',
  'agent_name', 'agency_name',
  'status', 'is_favourite', 'outdoor_description', 'pros', 'cons', 'notes',
];

function rowToJson(row) {
  if (!row) return null;
  return {
    ...row,
    status: row.status === 'archived' ? 'didnt_like' : row.status,
    commute_is_estimate: !!row.commute_is_estimate,
    walkability_is_estimate: !!row.walkability_is_estimate,
    is_favourite: !!row.is_favourite,
    inspection_registered: !!row.inspection_registered,
  };
}

async function listProperties({ status, suburb, sort, order } = {}) {
  await init();
  let sql = 'SELECT * FROM properties';
  const where = [];
  const args = {};
  if (status) {
    if (status === 'didnt_like') {
      where.push("status IN ('didnt_like', 'archived')");
    } else {
      where.push('status = :status');
      args.status = status;
    }
  }
  if (suburb) { where.push('suburb = :suburb'); args.suburb = suburb; }
  if (where.length) sql += ' WHERE ' + where.join(' AND ');

  const sortable = new Set(['street_address', 'suburb', 'rental_price_weekly', 'bedrooms', 'floor_area_sqm', 'commute_minutes', 'walkability_rating', 'suitability_rating', 'next_inspection_at', 'date_added', 'is_favourite']);
  const sortCol = sortable.has(sort) ? sort : 'date_added';
  const sortOrder = order === 'asc' ? 'ASC' : 'DESC';
  sql += ` ORDER BY ${sortCol} ${sortOrder}`;

  const result = await client.execute({ sql, args });
  return result.rows.map(rowToJson);
}

async function getProperty(id) {
  await init();
  const result = await client.execute({ sql: 'SELECT * FROM properties WHERE id = :id', args: { id } });
  return rowToJson(result.rows[0]);
}

async function addProperty(data) {
  await init();
  const id = data.id || crypto.randomUUID();
  const now = new Date().toISOString();

  const cols = ['id', 'date_added', 'date_updated'];
  const placeholders = [':id', ':date_added', ':date_updated'];
  const args = { id, date_added: now, date_updated: now };

  for (const col of COLUMNS) {
    if (col === 'id') continue;
    if (data[col] !== undefined) {
      cols.push(col);
      placeholders.push(`:${col}`);
      args[col] = normalizeValue(col, data[col]);
    }
  }

  const sql = `INSERT INTO properties (${cols.join(', ')}) VALUES (${placeholders.join(', ')})`;
  await client.execute({ sql, args });
  return getProperty(id);
}

async function updateProperty(id, data) {
  await init();
  const existing = await getProperty(id);
  if (!existing) return null;

  const sets = [];
  const args = { id };
  for (const col of COLUMNS) {
    if (col === 'id') continue;
    if (data[col] !== undefined) {
      sets.push(`${col} = :${col}`);
      args[col] = normalizeValue(col, data[col]);
    }
  }
  if (!sets.length) return existing;

  sets.push('date_updated = :date_updated');
  args.date_updated = new Date().toISOString();

  const sql = `UPDATE properties SET ${sets.join(', ')} WHERE id = :id`;
  await client.execute({ sql, args });
  return getProperty(id);
}

async function deleteProperty(id) {
  await init();
  const result = await client.execute({ sql: 'DELETE FROM properties WHERE id = :id', args: { id } });
  return result.rowsAffected > 0;
}

function normalizeValue(col, value) {
  if (value === null) return null;
  if (col === 'commute_is_estimate' || col === 'walkability_is_estimate' || col === 'is_favourite' || col === 'inspection_registered') {
    return value ? 1 : 0;
  }
  if (col === 'status' && value === 'archived') return 'didnt_like';
  return value;
}

module.exports = {
  init,
  listProperties,
  getProperty,
  addProperty,
  updateProperty,
  deleteProperty,
  COLUMNS,
};
