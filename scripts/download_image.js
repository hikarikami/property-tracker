#!/usr/bin/env node
// Download a listing photo into data/images and print the web path to use
// as a property's thumbnail_path (e.g. "/images/<id>.jpg").
//
// Usage: node scripts/download_image.js <image-url> [id-or-filename]
//
// If no filename is given, one is derived from a random id. Images saved
// from realestate.com.au listings tend to disappear once the listing is
// removed, so we keep a local copy rather than linking the hosted URL.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const IMAGES_DIR = path.join(__dirname, '..', 'data', 'images');
fs.mkdirSync(IMAGES_DIR, { recursive: true });

function extFromContentType(ct) {
  if (!ct) return '.jpg';
  if (ct.includes('png')) return '.png';
  if (ct.includes('webp')) return '.webp';
  if (ct.includes('gif')) return '.gif';
  return '.jpg';
}

async function main() {
  const url = process.argv[2];
  if (!url) {
    console.error('Usage: node scripts/download_image.js <image-url> [id-or-filename]');
    process.exit(1);
  }

  const res = await fetch(url);
  if (!res.ok) {
    console.error(`Failed to download image: HTTP ${res.status}`);
    process.exit(1);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const ext = extFromContentType(res.headers.get('content-type'));
  let name = process.argv[3] || crypto.randomUUID();
  if (!path.extname(name)) name += ext;

  const filePath = path.join(IMAGES_DIR, name);
  fs.writeFileSync(filePath, buf);

  console.log(`/images/${name}`);
}

main().catch((e) => {
  console.error('Error: ' + e.message);
  process.exit(1);
});
