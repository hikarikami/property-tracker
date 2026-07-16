// Google Maps Platform helpers for enriching a property:
//   - geocode(address)        -> { lat, lng, formatted }   (Geocoding API)
//   - transitCommute(latLng)  -> { minutes, distanceKm }   (Routes API)
//   - nearbyCount(latLng,...) -> { count, names }          (Places API New)
//
// All calls use one server-side key, GOOGLE_MAPS_API_KEY (never expose it to
// the browser). See README "Google Maps enrichment" for how to create and
// restrict the key. Used by scripts/enrich_property.js.

const KEY = process.env.GOOGLE_MAPS_API_KEY;

// User-specific commute settings live in .env, not in shared source control.
const WORK_ADDRESS = process.env.WORK_ADDRESS;
const TIMEZONE = process.env.APP_TIMEZONE || 'Australia/Adelaide';

function requireKey() {
  if (!KEY) {
    throw new Error('GOOGLE_MAPS_API_KEY is not set. Add it to .env (and to Vercel env vars). See README "Google Maps enrichment".');
  }
}

function requireWorkAddress() {
  if (!WORK_ADDRESS) {
    throw new Error('WORK_ADDRESS is not set. Add the commute destination to .env (and to Vercel env vars).');
  }
}

// Centre of Adelaide — Victoria Square / Tarntanyangga.
const ADELAIDE_CBD = { lat: -34.9287, lng: 138.6007 };

// Straight-line (great-circle) distance in km between two {lat,lng} points.
function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Straight-line km from a property's coordinates to the Adelaide CBD, 1 dp.
// No API call — derived from the lat/lng we already geocoded.
function cbdDistanceKm(latLng) {
  return +haversineKm(latLng, ADELAIDE_CBD).toFixed(1);
}

// --- Geocoding API: address -> coordinates ---------------------------------
async function geocode(address) {
  requireKey();
  const url = 'https://maps.googleapis.com/maps/api/geocode/json?address=' +
    encodeURIComponent(address) + '&key=' + KEY;
  const res = await fetch(url);
  const data = await res.json();
  if (data.status !== 'OK' || !data.results.length) {
    throw new Error(`Geocoding failed for "${address}": ${data.status} ${data.error_message || ''}`.trim());
  }
  const loc = data.results[0].geometry.location;
  return { lat: loc.lat, lng: loc.lng, formatted: data.results[0].formatted_address };
}

// --- "arrive by 9am next Monday" -------------------------------------------
// The Routes API needs an absolute future timestamp for transit. We always
// quote a representative weekday peak: 09:00 on the next upcoming Monday in
// Adelaide, returned as a UTC RFC-3339 string. Handles ACST/ACDT correctly
// by reading the zone's actual offset for that date.
function tzOffsetMinutes(date, timeZone) {
  const tz = new Date(date.toLocaleString('en-US', { timeZone }));
  const utc = new Date(date.toLocaleString('en-US', { timeZone: 'UTC' }));
  return Math.round((tz - utc) / 60000);
}

// The arrival times we sample across the morning window, and pick the
// fastest trip among them. [hour, minute] in Adelaide local time.
const ARRIVAL_WINDOW = [[8, 30], [9, 0], [9, 30]];

function nextMondayAt(hour, minute) {
  const now = new Date();
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  for (let i = 0; i <= 14; i++) {
    const probe = new Date(now.getTime() + i * 86400000);
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short',
    }).formatToParts(probe);
    const get = (t) => parts.find((p) => p.type === t).value;
    if (get('weekday') !== 'Mon') continue;
    const ymd = `${get('year')}-${get('month')}-${get('day')}`;
    const offset = tzOffsetMinutes(new Date(`${ymd}T${hh}:${mm}:00Z`), TIMEZONE);
    const utcMs = Date.parse(`${ymd}T${hh}:${mm}:00Z`) - offset * 60000;
    if (utcMs > now.getTime() + 120000) return new Date(utcMs).toISOString();
  }
  throw new Error(`Could not compute next Monday ${hh}:${mm} time`);
}

// Fastest public-transport trip to work across the Monday morning arrival
// window (8:30–9:30am). Samples each arrival time — and within each, the
// Routes API already returns the fastest of several route alternatives — then
// keeps the quickest overall.
async function fastestMorningCommute(latLng) {
  const samples = ARRIVAL_WINDOW.map(([h, m]) => nextMondayAt(h, m));
  const results = await Promise.all(samples.map((t) => transitCommute(latLng, t).catch(() => null)));
  const ok = results.filter(Boolean);
  if (!ok.length) throw new Error('No public-transport route found to work.');
  return ok.sort((a, b) => a.minutes - b.minutes)[0];
}

// --- Routes API: public-transport commute to work --------------------------
async function transitCommute(latLng, arrivalTimeISO = nextMondayAt(9, 0)) {
  requireKey();
  requireWorkAddress();
  const body = {
    origin: { location: { latLng: { latitude: latLng.lat, longitude: latLng.lng } } },
    destination: { address: WORK_ADDRESS },
    travelMode: 'TRANSIT',
    arrivalTime: arrivalTimeISO,
    // Ask for several departure/route options instead of just one, so we can
    // pick the fastest (Google's "Best" pick isn't always the quickest).
    computeAlternativeRoutes: true,
  };
  const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Routes API error: ${data.error?.message || res.status}`);
  if (!data.routes || !data.routes.length) throw new Error('No public-transport route found to work.');
  // Pick the route with the shortest travel time across all alternatives.
  const fastest = data.routes
    .map((r) => ({ seconds: parseInt(String(r.duration).replace('s', ''), 10), distanceMeters: r.distanceMeters }))
    .sort((a, b) => a.seconds - b.seconds)[0];
  return {
    minutes: Math.round(fastest.seconds / 60),
    distanceKm: fastest.distanceMeters ? +(fastest.distanceMeters / 1000).toFixed(1) : null,
    optionsConsidered: data.routes.length,
    arrivalTime: arrivalTimeISO,
  };
}

// --- Places API (New): nearby amenities of one type ------------------------
async function nearbyCount(latLng, includedType, radius) {
  requireKey();
  const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KEY,
      'X-Goog-FieldMask': 'places.displayName,places.primaryType,places.types',
    },
    body: JSON.stringify({
      includedTypes: [includedType],
      maxResultCount: 20,
      rankPreference: 'DISTANCE',
      locationRestriction: {
        circle: { center: { latitude: latLng.lat, longitude: latLng.lng }, radius },
      },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Places API error: ${data.error?.message || res.status}`);
  const places = (data.places || []).map((p) => ({
    name: p.displayName?.text || '',
    primaryType: p.primaryType || '',
    types: p.types || [],
  }));
  return { count: places.length, names: places.map((p) => p.name).filter(Boolean), places };
}

// A "supermarket" result that's really a petrol station / convenience store
// (e.g. OTR — On The Run) — counted at half rate, since it's not a real
// grocery shop. Detected by place type or an OTR/On-The-Run name match.
function isFuelOrConvenience(place) {
  const t = [place.primaryType, ...(place.types || [])];
  if (t.includes('gas_station') || t.includes('convenience_store')) return true;
  return /\botr\b|on the run/i.test(place.name);
}

// 0-10 walkability from amenity counts within the walking radii. Banded so
// scores actually spread across properties rather than everyone maxing out:
// supermarkets (groceries on foot) carry the most weight, then a spread of
// restaurants and cafés. Counts are capped at 20 each by nearbyCount.
// `supermarket` here is the half-rate-weighted count (OTRs/service stations
// counted as 0.5 each), so it can be fractional. Thresholds nudged up from the
// earlier version so high scores take more genuine density.
function walkabilityScore({ cafe, restaurant, supermarket }) {
  // supermarkets: max 4
  const superPts = supermarket >= 4 ? 4 : supermarket >= 3 ? 3 : supermarket >= 1 ? 2 : 0;
  // cafés: max 3
  const cafePts = cafe >= 8 ? 3 : cafe >= 4 ? 2 : cafe >= 1 ? 1 : 0;
  // restaurants: max 3
  const restPts = restaurant >= 12 ? 3 : restaurant >= 6 ? 2 : restaurant >= 1 ? 1 : 0;
  return Math.max(0, Math.min(10, superPts + cafePts + restPts));
}

module.exports = {
  WORK_ADDRESS,
  geocode,
  cbdDistanceKm,
  nextMondayAt,
  transitCommute,
  fastestMorningCommute,
  nearbyCount,
  isFuelOrConvenience,
  walkabilityScore,
};
