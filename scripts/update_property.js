#!/usr/bin/env node
// Update an existing property record (e.g. fill in a field discovered after
// the property was first added).
//
// Usage:
//   node scripts/update_property.js <id> '{"commute_minutes": 25, "commute_is_estimate": true}'
//   node scripts/update_property.js <id> path/to/patch.json
//   echo '{...}' | node scripts/update_property.js <id>

const fs = require('node:fs');
const path = require('node:path');
const db = require('../server/db');

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

function getInput() {
  const arg = process.argv[3];
  if (arg) {
    if (arg.trim().startsWith('{')) return arg;
    const filePath = path.resolve(arg);
    return fs.readFileSync(filePath, 'utf8');
  }
  return readStdin();
}

async function main() {
  const id = process.argv[2];
  if (!id) {
    console.error('Usage: node scripts/update_property.js <id> <json|file|-stdin->');
    process.exit(1);
  }

  const raw = getInput();
  if (!raw || !raw.trim()) {
    console.error('No input provided.');
    process.exit(1);
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error('Invalid JSON input: ' + e.message);
    process.exit(1);
  }

  const updated = await db.updateProperty(id, data);
  if (!updated) {
    console.error(`No property found with id ${id}`);
    process.exit(1);
  }
  console.log(JSON.stringify(updated, null, 2));
}

main().catch((e) => {
  console.error('Error: ' + e.message);
  process.exit(1);
});
