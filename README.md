# Property Tracker

A small web app for collecting and comparing rental properties. It tracks the
listing details, commute, walkability, inspection times, photos, floorplans, and
a suitability rating based on criteria chosen by each user.

The app runs locally with SQLite by default and can optionally use a Turso cloud
database and deploy to Vercel.

## Start with a clean local setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env
cp CRITERIA.example.md CRITERIA.md
npm start
```

Open <http://localhost:4173>.

Without Turso settings, the first run creates a new empty
`data/properties.db`. The database, criteria, source PDFs, property images, and
environment file are ignored by Git so each clone starts with its own private
state.

## Personal configuration

### Search and ranking criteria

Edit `CRITERIA.md` with your household needs, must-haves, deal-breakers,
scoring weights, and any details that should not influence the score. Claude
reads this file when it evaluates a property.

`CRITERIA.example.md` is the shared template. `CRITERIA.md` is deliberately
untracked so different users can maintain different rankings without changing
the application code.

### Claude access

`CLAUDE.md` gives Claude project-specific instructions; it does not contain an
API key or grant access to anyone's Claude account. Each user signs in to Claude
Code, Cowork, or their preferred Claude client with their own account.

The application itself does not currently call the Anthropic API, so it does not
need an `ANTHROPIC_API_KEY`. If direct API calls are added later, put that key in
`.env` and add only an empty placeholder to `.env.example`.

### Environment variables

Configure these in `.env`:

```dotenv
# Optional: leave blank to use a new local SQLite database
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=

# Optional: required for automatic Maps enrichment
GOOGLE_MAPS_API_KEY=

# Used for public-transport commute calculations
WORK_ADDRESS=
APP_TIMEZONE=Australia/Adelaide
```

Never commit `.env`. When deploying, add the same values through the hosting
provider's environment-variable settings.

## Adding properties

`CLAUDE.md` contains the exact automation pipeline and guardrails Claude should
follow. The usual workflow is:

1. Save a listing PDF into `properties/`.
2. Ask Claude to process the new PDF using `CLAUDE.md`.
3. Claude extracts listing facts and writes thumbnail/floorplan images.
4. The property is inserted, enriched, and scored against `CRITERIA.md`.
5. The processed source PDF is moved to `properties/processed/`.

Extracting embedded PDF images requires Poppler and ImageMagick:

```bash
brew install poppler imagemagick
```

Property records can also be added or edited with the web interface.

## Command-line scripts

| Command | Purpose |
|---|---|
| `npm run add -- properties/pending/property.json` | Insert a property and attempt enrichment |
| `npm run update -- <id> '<json>'` | Patch an existing property |
| `npm run list` | Print all property records as JSON |
| `npm run enrich -- <id>` | Enrich one property with Google Maps |
| `npm run enrich -- --all` | Enrich every property |
| `npm run image -- <url> <filename>` | Download an allowed remote image |

## Google Maps enrichment

Automatic enrichment uses Google Maps Platform to:

- geocode each property;
- find a public-transport commute to `WORK_ADDRESS`; and
- count nearby cafes, restaurants, and supermarkets for walkability.

Enable the Geocoding API, Routes API, and Places API (New), then place a
server-side API key in `GOOGLE_MAPS_API_KEY`. Restrict the key to only those
APIs. The key is never sent to the browser.

The commute destination and timezone come from `.env`; no personal destination
is stored in the shared source code. Timing and walkability tuning live in
`server/google.js`.

If Maps configuration is missing or an API call fails, the property is still
saved and can be enriched later.

## Database options

### Local SQLite

Leave `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` blank. The app creates and
uses `data/properties.db`. Deleting that local file gives you a new empty
database on the next start.

### Turso

Create a database with the Turso CLI:

```bash
turso auth login
turso db create property-tracker
turso db show property-tracker --url
turso db tokens create property-tracker
```

Put the returned URL and token into `.env`, restart the app, and the schema will
be created automatically on first use.

`scripts/export_for_turso.js` is only needed when migrating an existing local
SQLite database into Turso. A new user does not need it.

## Deploying to Vercel

Create a separate Vercel project for each user, configure its environment
variables, then deploy:

```bash
npx vercel
npx vercel --prod
```

Local `.vercel` project metadata is ignored, so one user's deployment cannot be
accidentally linked from another clone.

Images are stored in `data/images/` and included in the serverless function by
`vercel.json`. Because personal images are not committed, each deployment must
receive its own images as part of that user's deployment workflow.

## Project layout

```text
CLAUDE.md                 Claude's shared processing workflow
CRITERIA.example.md       Template for user-specific rankings
CRITERIA.md               Private local ranking criteria (ignored)
server/
  index.js                Express application entry point
  db.js                   SQLite/Turso data access
  google.js               Maps enrichment
  schema.sql              Database schema
  routes/properties.js    REST API routes
public/                   Browser interface and static assets
scripts/                  Add, update, list, image, and enrichment tools
data/                     Private database and generated listing images
properties/               Private source PDFs and processing workspace
```

## Sharing and forking

Personal data and configuration remain outside Git, so multiple people can use
the same code repository independently. A user who only changes `.env`,
`CRITERIA.md`, listings, or database contents can simply clone the repository.

Someone who wants to change the application code should fork the repository to
their own GitHub account. They can optionally keep the original repository as an
`upstream` remote for future updates.
