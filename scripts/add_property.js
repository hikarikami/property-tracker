#!/usr/bin/env node
// Insert a new property record.
//
// Usage:
//   node scripts/add_property.js '{"street_address": "12 Smith St", "suburb": "Glenelg", ...}'
//   node scripts/add_property.js path/to/property.json
//   echo '{...}' | node scripts/add_property.js
//
// Prints the created record as JSON on success (exit 0), or an error message
// to stderr (exit 1). Required fields: street_address, suburb.
//
// This is the script Claude runs from chat after scraping a realestate.com.au
// listing and asking you for any fields it couldn't find automatically.

const fs = require('node:fs');
const path = require('node:path');
const db = require('../server/db');
const { enrichOne } = require('./enrich_property');

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function getInput() {
  const arg = process.argv[2];
  if (arg) {
    if (arg.trim().startsWith('{')) return arg;
    const filePath = path.resolve(arg);
    return fs.readFileSync(filePath, 'utf8');
  }
  return readStdin();
}

async function main() {
  const raw = getInput();
  if (!raw || !raw.trim()) {
    console.error('No input provided. Pass a JSON string, a path to a JSON file, or pipe JSON via stdin.');
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error('Invalid JSON input: ' + e.message);
    process.exit(1);
  }

  if (!data.street_address || !data.suburb) {
    console.error('street_address and suburb are required fields.');
    process.exit(1);
  }

  const created = await db.addProperty(data);

  // Auto-enrich with Google Maps data (commute + walkability). Best-effort:
  // if GOOGLE_MAPS_API_KEY isn't set or a call fails, the property is still
  // saved and you can run `npm run enrich -- <id>` later.
  try {
    await enrichOne(created);
    console.error('Enriched with commute + walkability data.');
  } catch (e) {
    console.error('Skipped auto-enrichment: ' + e.message);
  }

  // Re-read so the printed record includes the enrichment fields.
  console.log(JSON.stringify(await db.getProperty(created.id), null, 2));
}

main().catch((e) => {
  console.error('Error: ' + e.message);
  process.exit(1);
});
