# CLAUDE.md — automation pipeline for this project

This file is the literal run order for processing property listings. It's
deliberately just "what order, what command". Read `CRITERIA.md` before doing
any suitability scoring; it contains the current user's preferences, weights,
and exclusions. If it is missing, stop and ask the user to copy and customise
`CRITERIA.example.md`. For the schema and full script reference, see README.md.

Follow the order below exactly. When `CRITERIA.md` uses enriched fields such as
`commute_minutes` or `walkability_rating`, enrichment (step 6) must finish before
scoring (step 7).

## Prerequisites

Reading a PDF's text and photos needs nothing extra — the agent opens the
document directly. **Extracting the image files** (thumbnail + floorplan) into
`data/images/` needs two command-line tools:

```
brew install poppler imagemagick    # provides pdfimages / pdftotext and magick
```

(`magick` replaces the older `convert`; `convert` still works as a shim but is
deprecated in ImageMagick 7.) Enrichment additionally needs
`GOOGLE_MAPS_API_KEY` set — see README "Google Maps enrichment".

## Pipeline A — adding a new property from a PDF

1. **Find new PDFs.** Anything in `properties/*.pdf` not already sitting in
   `properties/processed/` is new. Process one at a time.

2. **Extract from the PDF.**
   - **Read the listing text and photos by opening the PDF directly** — the
     agent reads the document itself (address, price, beds/baths/parking,
     property type, description, available date, inspection time(s),
     agent/agency, and what each photo shows). No command-line text
     extraction is needed for this; `pdftotext -layout <pdf> -` is only a
     fallback if a PDF won't open directly.
   - **Writing the thumbnail + floorplan image files** to `data/images/`
     *does* need the tools below (see Prerequisites). `pdfimages -list <pdf>`
     to see what's embedded, then `pdfimages -all <pdf> <prefix>` to pull
     them out; pick the hero photo and the floorplan by dimensions. Flatten
     to jpg onto a white background, e.g.
     `magick <in>.png -background white -alpha remove -quality 88 data/images/<id>-thumb.jpg`.
     If poppler splits a floorplan into an RGB image + a separate grayscale
     soft-mask, composite them:
     `magick rgb.png mask.png -alpha off -compose CopyOpacity -composite -background white -alpha remove -alpha off data/images/<id>-floorplan.jpg`.
   - Name the files `<id>-thumb.jpg` / `<id>-floorplan.jpg` (the
     realestate.com.au property id) and set `thumbnail_path` /
     `floorplan_path` to `/images/<id>-thumb.jpg` etc.
   - Note explicitly if the PDF itself says "No floorplan available" —
     don't leave that ambiguous later. **But before treating it as having no
     floorplan, check for a user-supplied one**: the user often drops a
     floorplan they found elsewhere into `properties/` as
     `<id>-floorplan.{webp,jpg,png}` alongside the PDF. If present, use it —
     convert to `data/images/<id>-floorplan.jpg`
     (`magick properties/<id>-floorplan.webp -background white -alpha remove -quality 90 data/images/<id>-floorplan.jpg`),
     set `floorplan_path`, and read the floor area / room sizes off it. These
     supplied floorplans are often from a prior sale listing (e.g. Harris
     branded) — fine to use, just don't assume they match the current
     fit-out exactly. Once converted, the source `<id>-floorplan.webp` can be
     removed (it's now baked into `data/images/`).

3. **Cross-reference background sources** (plain web search/fetch, not a
   browser — realestate.com.au itself is always blocked, including via
   archives/mirrors): Domain.com.au property-profile/building-profile pages,
   onthehouse.com.au, propertyvalue.com.au, the agency's own site. Use these
   to confirm internal floor area, build year, and any flooring/AC detail
   the PDF left ambiguous.

4. **Resolve ambiguous facts from photos, not just text.** A wall-mounted
   unit visible in a living-room photo means split-system, even if the
   listing only says "reverse cycle air conditioning" generically. Check
   every room photo for flooring type. If a bedroom is never shown in any
   photo, its flooring is unconfirmed — default `flooring_type` to
   `some_carpet` rather than guessing `no_carpet`.

5. **Build the property JSON.** Include every field you can support from
   steps 2–4 *except* the ones that only exist after enrichment and
   scoring: `latitude`, `longitude`, `commute_minutes`, `commute_is_estimate`,
   `walkability_rating`, `walkability_is_estimate`, `walkability_basis`,
   `suitability_rating`, `suitability_basis`. Don't guess these — leave them
   out of the JSON entirely.
   - `pros`, `cons`, and `outdoor_description` describe this property on
     its own merits only — never comparisons to other rows in the table
     (see `CRITERIA.md` "Writing rules"). The list changes constantly;
     comparative phrasing goes stale or false the moment it does.
   - **Always set `property_type` to one of the valid values** — never bare
     `"unit"` (it has no label and renders as "—"). Best-guess from the
     listing/photos:
     - `house` — standalone house.
     - `townhouse` — multi-level dwelling sharing a wall (own street entry).
     - `unit_single_floor` (SFB) — unit in a *single-storey* block, so nobody
       lives above it (villa/maisonette-style group).
     - `unit_multi_floor` (MFB) — unit in a small 2+ storey block where units
       could be above (e.g. an upstairs unit in a block of six).
     - `apartment` — a unit in an actual multi-storey apartment building
       (larger complex).
     - `other` — only if genuinely none fit.

6. **Insert + enrich.**
   ```
   npm run add -- properties/pending/<file>.json
   ```
   (The `--` is required so npm forwards the file path to the script rather
   than swallowing it.)
   This both inserts the row and auto-calls `enrich_property.js`
   (geocode → Routes API commute → Places API walkability) before
   returning. Wait for this command to finish. If `CRITERIA.md` uses commute
   or walkability, check that the printed record has real, non-null values
   before moving to step 7. If it printed "Skipped auto-enrichment" (e.g.
   missing API key or a transient API failure), run `npm run enrich -- <id>`.
   Never score an enriched criterion against missing or invented data.

7. **Score `suitability_rating`** using the current user's rules in
   `CRITERIA.md`. If those rules use commute, walkability, or another enriched
   field, use the real value written in step 6 and never substitute a guess.
   Write `suitability_basis` with the relevant facts and no comparisons to
   other properties.

8. **Patch the record** with the score + narrative fields that could only
   be computed after step 6/7:
   ```
   node scripts/update_property.js <id> '{"suitability_rating": N, "suitability_basis": "...", "pros": "...", "cons": "..."}'
   ```

9. **Move the PDF**: `mv properties/<id>-details.pdf properties/processed/`.

10. **Deploy if this is going live**: `npx vercel --prod` (skip if you're just
    running locally via `npm start`). A new deployment is required for newly
    added photos to appear on the live site — images live in
    `data/images/`, served by `express.static()` inside the same serverless
    function (`api/index.js`), and that function is a frozen snapshot from
    whatever the last `vercel --prod` run saw on disk. Adding a property
    locally never updates the live deployment by itself; until the next
    `vercel --prod`, the production site keeps serving the old snapshot —
    new rows will appear with broken thumbnails. `vercel.json` now sets
    `functions["api/index.js"].includeFiles` to `data/images/**` so the
    build always bundles every current image, not just the ones Node File
    Trace can find through static analysis.

## Pipeline B — re-scoring properties already in the table

Use this whenever the criteria or scoring weights change (e.g. this round),
or just to sanity-check the whole table periodically.

1. `npm run list` → pulls every property's full current record, including
   live `commute_minutes`/`walkability_rating`.
2. For each row, if its address changed or its commute/walkability look
   stale, re-run `npm run enrich -- <id>` first and wait for it to finish.
3. Recompute `suitability_rating` from `CRITERIA.md` using that row's own data.
4. Rewrite `pros`/`cons`/`suitability_basis` — still no comparisons to other
   rows — and patch via `update_property.js` as in step 8 above.

## Guardrails (apply to both pipelines)

- Never invent a `commute_minutes` or `walkability_rating` value by hand —
  only `enrich_property.js` (Google Maps APIs) writes those now. If
  enrichment fails repeatedly, leave the fields null rather than estimating.
- Never write pros/cons/notes/`outdoor_description`/`suitability_basis` that
  reference other properties in the table, even loosely ("best of the
  group," "worse than the last one"). State the fact, let the score and the
  reader's own comparison do the rest.
- Apply every scoring exclusion listed in `CRITERIA.md`. Capture excluded but
  useful logistical details in `notes`/`cons` without changing the rating.
- `properties/pending/*.json` is scratch space only — nothing in the app
  reads it automatically. Delete a file from there once its `add`/`update`
  command has been confirmed successful; leftovers don't mean anything
  broke, but clean them up so the folder reflects what's actually still
  queued.
