#!/usr/bin/env node
// Enrich a property with real Google Maps data, replacing the old manual /
// chrome-extension lookups:
//   - geocodes the address (caches latitude/longitude on the row)
//   - public-transport commute to work, arriving 9am next Monday -> commute_minutes
//   - cafés / restaurants / supermarkets within 1.2 km -> walkability_rating + basis
//
// Usage (loads .env via the npm script so the Google + Turso keys are set):
//   npm run enrich -- <property-id>
//   npm run enrich -- --all          # enrich every property
//
// Both commute_is_estimate and walkability_is_estimate are set to 0 (false),
// since these are now real measurements rather than guesses.

const db = require('../server/db');
const g = require('../server/google');

// Cafés/restaurants are only useful if they're a quick stroll; groceries are
// worth a slightly longer walk. Radii in metres (straight-line ≈ walk time).
const DINING_RADIUS_M = 700;       // ~9 min walk — cafés & restaurants
const SUPERMARKET_RADIUS_M = 1000; // ~12 min walk — supermarkets

async function enrichOne(p) {
  const address = [p.street_address, p.suburb, p.state, p.postcode].filter(Boolean).join(', ');
  const geo = await g.geocode(address);
  const latLng = { lat: geo.lat, lng: geo.lng };

  const commute = await g.fastestMorningCommute(latLng);

  const [cafe, restaurant, supermarket] = await Promise.all([
    g.nearbyCount(latLng, 'cafe', DINING_RADIUS_M),
    g.nearbyCount(latLng, 'restaurant', DINING_RADIUS_M),
    g.nearbyCount(latLng, 'supermarket', SUPERMARKET_RADIUS_M),
  ]);

  // Split supermarket hits into real grocery stores vs OTRs/service stations,
  // which only count at half rate towards the score.
  const realSupers = supermarket.places.filter((pl) => !g.isFuelOrConvenience(pl));
  const fuelSupers = supermarket.places.filter((pl) => g.isFuelOrConvenience(pl));
  const supermarketWeighted = realSupers.length + 0.5 * fuelSupers.length;

  const counts = { cafe: cafe.count, restaurant: restaurant.count, supermarket: supermarketWeighted };
  const rating = g.walkabilityScore(counts);

  let basis = `${cafe.count} cafés, ${restaurant.count} restaurants within ~9 min walk; ` +
    `${realSupers.length} supermarkets`;
  if (fuelSupers.length) basis += ` plus ${fuelSupers.length} service station${fuelSupers.length > 1 ? 's' : ''} (half-rated)`;
  basis += ' within ~12 min walk';
  if (realSupers.length) basis += `. Supermarkets: ${realSupers.map((pl) => pl.name).slice(0, 3).join(', ')}`;
  basis += '.';

  await db.updateProperty(p.id, {
    latitude: geo.lat,
    longitude: geo.lng,
    cbd_distance_km: g.cbdDistanceKm(latLng),
    commute_destination: g.WORK_ADDRESS,
    commute_minutes: commute.minutes,
    commute_is_estimate: false,
    walkability_rating: rating,
    walkability_is_estimate: false,
    walkability_basis: basis,
  });

  return { commute, rating, counts, cafe: cafe.count, restaurant: restaurant.count, realSupers: realSupers.length, fuelSupers: fuelSupers.length };
}

module.exports = { enrichOne };

// Only run the CLI when invoked directly (not when required by add_property.js).
if (require.main !== module) return;

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('Usage: npm run enrich -- <property-id|--all>');
    process.exit(1);
  }

  await db.init();
  const targets = arg === '--all'
    ? await db.listProperties({})
    : [await db.getProperty(arg)];

  if (!targets[0]) {
    console.error('No property found for', arg);
    process.exit(1);
  }

  let failures = 0;
  for (const p of targets) {
    process.stdout.write(`• ${p.street_address || p.id} … `);
    try {
      const r = await enrichOne(p);
      console.log(`commute ${r.commute.minutes} min · walkability ${r.rating}/10 ` +
        `(${r.cafe} cafés, ${r.restaurant} restaurants, ${r.realSupers} supermarkets` +
        `${r.fuelSupers ? ` +${r.fuelSupers} servo` : ''})`);
    } catch (e) {
      failures++;
      console.log('FAILED — ' + e.message);
    }
  }

  if (failures) {
    console.error(`\n${failures} of ${targets.length} failed.`);
    process.exit(1);
  }
  console.log(`\nDone. Enriched ${targets.length} propert${targets.length === 1 ? 'y' : 'ies'}.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
