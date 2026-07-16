#!/usr/bin/env node
// Print all properties as JSON. Useful for checking for duplicates before
// adding a new one, or for matching a Gmail address against existing rows.
//
// Usage: node scripts/list_properties.js

const db = require('../server/db');

db.listProperties().then((rows) => {
  console.log(JSON.stringify(rows, null, 2));
}).catch((e) => {
  console.error('Error: ' + e.message);
  process.exit(1);
});
