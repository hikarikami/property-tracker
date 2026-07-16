const state = {
  properties: [],
  sort: 'date_added',
  order: 'desc',
  search: '',
  status: '',
  hideArchived: true,
  maxDistance: 14, // km from CBD; DISTANCE_MAX means "any distance" (no filter)
  view: 'list',
};

// Top of the distance slider's range — treated as "Any" (no upper limit).
const DISTANCE_MAX = 14;

const PROPERTY_TYPE_LABELS = {
  unit_multi_floor: 'Unit - MFB',
  unit_single_floor: 'Unit - SFB',
  apartment: 'Apartment',
  townhouse: 'Townhouse',
  house: 'House',
  other: 'Other',
};

const FLOORING_LABELS = {
  no_carpet: 'None',
  some_carpet: 'Some',
  full_carpet: 'Full',
  unknown: 'Unknown',
};

const STATUS_LABELS = {
  considering: 'Considering',
  inspecting: 'Inspecting',
  applied: 'Applied',
  didnt_like: "Didn't like",
  rejected: 'Rejected',
  offer_made: 'Offer made',
  archived: 'Archived',
};

const ARCHIVED_STATUSES = new Set(['didnt_like', 'rejected', 'archived']);

// Inline Lucide icons (bed / shower-head / car) for the Type column's
// bed·bath·car stat row. Copied directly from the lucide-static package so
// the path data is exact, sized down to 13px and colored via currentColor
// so they inherit the muted text-base-content/60 color set on statsRow.
const ICONS = {
  bed: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>',
  bath: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 4 2.5 2.5"/><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7"/><path d="M15 5 5 15"/><path d="M14 17v.01"/><path d="M10 16v.01"/><path d="M13 13v.01"/><path d="M16 10v.01"/><path d="M11 20v.01"/><path d="M17 14v.01"/><path d="M20 11v.01"/></svg>',
  car: '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></svg>',
  externalLink: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  star: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>',
  chevronDown: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  map: '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"/><path d="M15 5.764v15"/><path d="M9 3.236v15"/></svg>',
};

// Builds a Google Maps "search" URL from a property's address parts. Passing
// a plain address string (no geocoding needed) opens the location in the
// Google Maps app on mobile and maps.google.com on desktop.
function mapsUrl(p) {
  const q = [p.street_address, p.suburb, p.state, p.postcode].filter(Boolean).join(', ');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
}

// The currently open address menu, so opening another (or clicking/scrolling
// away) closes it first — only one is ever visible at a time.
let openAddressMenu = null;
function closeAddressMenu() {
  if (openAddressMenu) {
    openAddressMenu.classList.add('hidden');
    openAddressMenu = null;
  }
}
// Any click outside a menu, Escape, or a scroll dismisses the open menu.
document.addEventListener('click', closeAddressMenu);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAddressMenu(); });
window.addEventListener('scroll', closeAddressMenu, true);

// The address as a tappable trigger that opens a daisyUI dropdown menu with
// "Listing" (the realestate.com.au link, when present) and "Show on Map".
// The menu lives on <body> (not inside the row) so the list table's
// overflow-x:auto container can't clip it — the same approach the floating
// tooltip uses. Position is computed on open from the trigger's rect,
// flipping above it near the viewport bottom. Hidden by default via the
// `hidden` class, so it never shows unless explicitly opened (we don't rely
// on the native Popover API's display behaviour, which isn't universal).
function addressDropdown(p, triggerClass) {
  const wrap = document.createElement('span');
  wrap.className = 'inline-block';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = triggerClass;
  const text = document.createElement('span');
  text.className = 'truncate';
  text.textContent = p.street_address || '—';
  trigger.appendChild(text);
  const caret = document.createElement('span');
  caret.className = 'ml-1 inline-flex shrink-0 text-base-content/50';
  caret.innerHTML = ICONS.chevronDown;
  trigger.appendChild(caret);
  wrap.appendChild(trigger);

  const menu = document.createElement('ul');
  menu.className = 'address-menu menu w-48 rounded-box bg-base-100 p-2 shadow-lg border border-base-300 fixed z-[80] hidden';
  if (p.listing_url) menu.appendChild(menuLink('Listing', p.listing_url, ICONS.externalLink));
  menu.appendChild(menuLink('Show on Map', mapsUrl(p), ICONS.map));
  // Clicks inside the menu shouldn't bubble to the document handler (which
  // would close it) or to the row's openModal handler.
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.body.appendChild(menu);

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = openAddressMenu === menu;
    closeAddressMenu();
    if (wasOpen) return;
    menu.classList.remove('hidden');
    const r = trigger.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const margin = 6;
    let top = r.bottom + margin;
    if (top + mr.height > window.innerHeight - margin) {
      top = Math.max(margin, r.top - mr.height - margin);
    }
    let left = Math.min(r.left, window.innerWidth - mr.width - margin);
    left = Math.max(left, margin);
    menu.style.top = top + 'px';
    menu.style.left = left + 'px';
    openAddressMenu = menu;
  });

  return wrap;
}

function menuLink(label, href, icon) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.innerHTML = `<span class="inline-flex shrink-0 text-base-content/60">${icon}</span><span>${label}</span>`;
  // Open in the new tab, then dismiss the menu.
  a.addEventListener('click', closeAddressMenu);
  li.appendChild(a);
  return li;
}

// Clickable status badge that opens a floating menu to change status in-place.
// Follows the same floating-menu pattern as addressDropdown — menu lives on
// <body> so it can't be clipped by overflow:hidden ancestors.
function statusDropdown(p) {
  const wrap = document.createElement('span');
  wrap.className = 'inline-block';

  const badge = document.createElement('button');
  badge.type = 'button';
  const paint = () => {
    badge.className = `badge badge-soft cursor-pointer ${statusBadgeClass(p.status)}`;
    badge.textContent = STATUS_LABELS[p.status] || p.status || 'Considering';
  };
  paint();
  wrap.appendChild(badge);

  const menu = document.createElement('ul');
  menu.className = 'address-menu menu w-44 rounded-box bg-base-100 p-2 shadow-lg border border-base-300 fixed z-[80] hidden';
  for (const [value, label] of Object.entries(STATUS_LABELS)) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'text-sm';
    const dot = document.createElement('span');
    dot.className = `badge badge-soft badge-xs ${statusBadgeClass(value)}`;
    btn.appendChild(dot);
    btn.appendChild(document.createTextNode(label));
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      closeAddressMenu();
      const prev = p.status;
      p.status = value;
      paint();
      try {
        const res = await fetch(`/api/properties/${p.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: value }),
        });
        if (!res.ok) throw new Error(res.statusText);
      } catch (err) {
        p.status = prev;
        paint();
        alert('Failed to update status: ' + err.message);
      }
    });
    li.appendChild(btn);
    menu.appendChild(li);
  }
  menu.addEventListener('click', (e) => e.stopPropagation());
  document.body.appendChild(menu);

  badge.addEventListener('click', (e) => {
    e.stopPropagation();
    const wasOpen = openAddressMenu === menu;
    closeAddressMenu();
    if (wasOpen) return;
    menu.classList.remove('hidden');
    const r = badge.getBoundingClientRect();
    const mr = menu.getBoundingClientRect();
    const margin = 6;
    let top = r.bottom + margin;
    if (top + mr.height > window.innerHeight - margin) {
      top = Math.max(margin, r.top - mr.height - margin);
    }
    let left = Math.min(r.left, window.innerWidth - mr.width - margin);
    left = Math.max(left, margin);
    menu.style.top = top + 'px';
    menu.style.left = left + 'px';
    openAddressMenu = menu;
  });

  return wrap;
}

// A clickable star toggle for a property. Empty (outline) when not
// favourited; filled orange/yellow when favourited. Clicking flips the
// flag via a PUT and updates the UI in place without a full reload.
function favouriteToggle(p) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = p.is_favourite ? 'Favourited — click to unstar' : 'Click to favourite';
  btn.setAttribute('aria-label', btn.title);
  const paint = () => {
    btn.className = 'inline-flex items-center justify-center transition-colors ' +
      (p.is_favourite ? 'text-amber-400' : 'text-base-content/30 hover:text-amber-400');
    btn.innerHTML = ICONS.star;
    btn.querySelector('svg').setAttribute('fill', p.is_favourite ? 'currentColor' : 'none');
  };
  paint();
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const next = !p.is_favourite;
    p.is_favourite = next;
    paint();
    try {
      const res = await fetch(`/api/properties/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_favourite: next }),
      });
      if (!res.ok) throw new Error(res.statusText);
    } catch (err) {
      p.is_favourite = !next; // revert on failure
      paint();
      alert('Failed to update favourite: ' + err.message);
    }
  });
  return btn;
}

// A clickable "Registered" badge for an inspection: green/filled when you've
// registered to inspect, muted/ghost when not. Click toggles it (optimistic,
// reverts on failure) and stamps inspection_registered_at. Manual for now —
// the future Gmail sync would set the same flag automatically.
function registeredToggle(p) {
  const btn = document.createElement('button');
  btn.type = 'button';
  const paint = () => {
    btn.className = 'badge badge-sm cursor-pointer whitespace-nowrap ' +
      (p.inspection_registered ? 'badge-success' : 'badge-ghost text-base-content/60');
    btn.textContent = p.inspection_registered ? '✓ Registered' : 'Not registered';
    btn.title = p.inspection_registered
      ? (p.inspection_registered_at
          ? 'Registered ' + new Date(p.inspection_registered_at).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ' — click to undo'
          : 'Registered — click to undo')
      : 'Click to mark as registered for inspection';
  };
  paint();
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const next = !p.inspection_registered;
    const prevAt = p.inspection_registered_at;
    p.inspection_registered = next;
    p.inspection_registered_at = next ? new Date().toISOString() : null;
    paint();
    try {
      const res = await fetch(`/api/properties/${p.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspection_registered: next, inspection_registered_at: p.inspection_registered_at }),
      });
      if (!res.ok) throw new Error(res.statusText);
    } catch (err) {
      p.inspection_registered = !next; // revert on failure
      p.inspection_registered_at = prevAt;
      paint();
      alert('Failed to update registration: ' + err.message);
    }
  });
  return btn;
}

// One stat-item (icon + count) for the Type column's bottom row; omitted
// entirely when the value is null/undefined so e.g. a unit with no parking
// just shows bed+bath.
function statItem(iconName, value) {
  if (value === null || value === undefined) return '';
  return `<span class="inline-flex items-center gap-1 text-xs">${ICONS[iconName]}<span>${value}</span></span>`;
}

const tbody = document.getElementById('propertyTbody');
const listView = document.getElementById('listView');
const cardView = document.getElementById('cardView');
const emptyState = document.getElementById('emptyState');
const countLabel = document.getElementById('countLabel');
const statusFilter = document.getElementById('statusFilter');
const searchInput = document.getElementById('searchInput');
const hideArchivedToggle = document.getElementById('hideArchivedToggle');
const distanceFilter = document.getElementById('distanceFilter');
const distanceLabel = document.getElementById('distanceLabel');
const viewModeInputs = document.querySelectorAll('input[name="viewMode"]');

async function loadMeta() {
  const res = await fetch('/api/properties/meta');
  const meta = await res.json();
  for (const s of meta.statuses) {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = STATUS_LABELS[s] || s;
    statusFilter.appendChild(opt);
  }
}

function showTableSkeleton() {
  listView.hidden = false;
  emptyState.hidden = true;
  cardView.hidden = true;
  tbody.innerHTML = '';
  const cols = 15;
  const widths = ['w-5', 'w-20', 'w-36', 'w-14', 'w-20', 'w-12', 'w-16', 'w-12', 'w-24', 'w-14', 'w-10', 'w-24', 'w-32', 'w-32', 'w-16'];
  for (let i = 0; i < 6; i++) {
    const tr = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const td = document.createElement('td');
      const bar = document.createElement('div');
      bar.className = `skeleton h-4 rounded ${widths[c] || 'w-16'}`;
      td.appendChild(bar);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

async function loadProperties() {
  const isFirstLoad = state.properties.length === 0;
  if (isFirstLoad) showTableSkeleton();
  const params = new URLSearchParams();
  if (state.status) params.set('status', state.status);
  params.set('sort', state.sort);
  params.set('order', state.order);
  const res = await fetch('/api/properties?' + params.toString());
  state.properties = await res.json();
  render();
}

function matchesSearch(p) {
  if (!state.search) return true;
  const q = state.search.toLowerCase();
  return (p.street_address || '').toLowerCase().includes(q) ||
         (p.suburb || '').toLowerCase().includes(q);
}

function matchesDistance(p) {
  if (state.maxDistance >= DISTANCE_MAX) return true; // "Any" — no filter
  return p.cbd_distance_km != null && p.cbd_distance_km <= state.maxDistance;
}

function isArchivedStatus(status) {
  return ARCHIVED_STATUSES.has(status);
}

function fmtMoney(v) {
  if (v === null || v === undefined) return '—';
  return `$${Math.round(v)}`;
}

function fmtNum(v, suffix = '') {
  if (v === null || v === undefined) return '—';
  return `${v}${suffix}`;
}

// Color-codes the Suitability score so it's scannable at a glance: green 8+,
// amber 5-7, red below 5. Uses daisyUI's soft badge color variants.
function suitabilityBadgeClass(rating) {
  if (rating >= 8) return 'badge-success';
  if (rating >= 5) return 'badge-warning';
  return 'badge-error';
}

// Maps a property's status to a daisyUI badge color variant.
function statusBadgeClass(status) {
  return {
    considering: 'badge-neutral',
    inspecting: 'badge-info',
    applied: 'badge-secondary',
    didnt_like: 'badge-ghost',
    rejected: 'badge-error',
    offer_made: 'badge-warning',
    archived: 'badge-ghost',
  }[status] || 'badge-neutral';
}

function render() {
  // Address menus live on <body>, so clear any from a previous render (and
  // any currently-open one) before rebuilding the rows/cards below.
  closeAddressMenu();
  document.querySelectorAll('.address-menu').forEach((el) => el.remove());

  const rows = state.properties
    .filter(matchesSearch)
    .filter(matchesDistance)
    .filter((p) => !state.hideArchived || !isArchivedStatus(p.status));
  countLabel.textContent = `${rows.length} propert${rows.length === 1 ? 'y' : 'ies'}`;
  tbody.innerHTML = '';
  cardView.innerHTML = '';
  emptyState.hidden = rows.length > 0;
  listView.hidden = state.view !== 'list' || rows.length === 0;
  cardView.hidden = state.view !== 'card' || rows.length === 0;

  if (state.view === 'card') {
    for (const p of rows) cardView.appendChild(propertyCard(p));
    return;
  }

  for (const p of rows) {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-base-200 cursor-pointer';
    tr.dataset.id = p.id;
    tr.addEventListener('click', () => openModal(p));

    // favourite star — first column, click toggles without opening the modal
    const tdFav = document.createElement('td');
    tdFav.className = 'text-center align-middle';
    tdFav.appendChild(favouriteToggle(p));
    tr.appendChild(tdFav);

    // suitability + thumbnail — thumbnail is the visual anchor for the rank
    // column, with the score pinned over the bottom-right corner.
    const tdRank = document.createElement('td');
    const rankFrame = document.createElement('div');
    rankFrame.className = 'relative inline-block w-[120px] align-top';
    if (p.thumbnail_path) {
      const img = document.createElement('img');
      img.className = 'thumbnail w-[120px] h-20 max-w-none rounded object-cover bg-base-200 block';
      img.src = p.thumbnail_path;
      img.alt = p.street_address;
      rankFrame.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'w-[120px] h-20 rounded bg-primary/10 text-primary flex items-center justify-center text-[10px]';
      ph.textContent = 'no photo';
      rankFrame.appendChild(ph);
    }
    const rankBadge = document.createElement('span');
    rankBadge.className = 'tooltip-wrap cursor-help absolute bottom-1.5 right-1.5';
    rankBadge.dataset.tooltip = p.suitability_basis || 'No breakdown available.';
    const rankInner = document.createElement('span');
    rankInner.className = 'badge badge-soft shadow-sm ' + (
      p.suitability_rating !== null && p.suitability_rating !== undefined
        ? suitabilityBadgeClass(p.suitability_rating)
        : 'badge-neutral'
    );
    rankInner.textContent = p.suitability_rating !== null && p.suitability_rating !== undefined
      ? `${p.suitability_rating}/10`
      : '—';
    rankBadge.appendChild(rankInner);
    rankFrame.appendChild(rankBadge);
    tdRank.appendChild(rankFrame);
    tr.appendChild(tdRank);

    // address (street opens a dropdown: Listing + Show on Map; suburb below)
    const tdAddress = document.createElement('td');
    tdAddress.className = 'min-w-[182px]';
    const addressLine = document.createElement('div');
    addressLine.appendChild(addressDropdown(p,
      'inline-flex max-w-[260px] items-center font-semibold underline decoration-dotted text-base-content hover:text-primary cursor-pointer'));
    const suburbLine = document.createElement('div');
    suburbLine.className = 'text-xs text-base-content/60 mt-0.5';
    suburbLine.textContent = p.suburb || '—';
    tdAddress.appendChild(addressLine);
    tdAddress.appendChild(suburbLine);
    tr.appendChild(tdAddress);

    tr.appendChild(td(fmtMoney(p.rental_price_weekly)));

    // type + bed/bath/car — merged into one column, two rows: property type
    // on top, then bed/bath/car icons with counts (icons omitted if that
    // count is unset, e.g. no parking).
    const tdTypeBeds = document.createElement('td');
    tdTypeBeds.className = 'min-w-[132px]';
    const typeRow = document.createElement('div');
    typeRow.className = 'font-medium';
    typeRow.textContent = PROPERTY_TYPE_LABELS[p.property_type] || '—';
    const statsRow = document.createElement('div');
    statsRow.className = 'flex gap-2.5 mt-0.5 text-base-content/60';
    const stats = statItem('bed', p.bedrooms) + statItem('bath', p.bathrooms) + statItem('car', p.parking);
    statsRow.innerHTML = stats || '<span class="text-xs">—</span>';
    tdTypeBeds.appendChild(typeRow);
    tdTypeBeds.appendChild(statsRow);
    tr.appendChild(tdTypeBeds);

    tr.appendChild(td(FLOORING_LABELS[p.flooring_type] || '—'));
    const tdAc = td(p.ac_type || '—');
    tdAc.className = 'min-w-[142px]';
    tr.appendChild(tdAc);

    // floor area with land size tooltip
    const tdArea = document.createElement('td');
    if (p.floor_area_sqm) {
      const span = document.createElement('span');
      span.textContent = `${p.floor_area_sqm} m²`;
      if (p.land_area_sqm) {
        span.className = 'tooltip-wrap underline decoration-dotted decoration-base-content/40 cursor-help';
        span.dataset.tooltip = `Living space: ${p.floor_area_sqm} m²\nLand size: ${p.land_area_sqm} m²`;
      }
      tdArea.appendChild(span);
    } else {
      tdArea.textContent = '—';
    }
    tr.appendChild(tdArea);

    // outdoor
    tr.appendChild(clampCell(p.outdoor_description, 'min-w-[220px]'));

    // commute
    const tdCommute = document.createElement('td');
    if (p.commute_minutes !== null && p.commute_minutes !== undefined) {
      const span = document.createElement('span');
      span.textContent = `${p.commute_is_estimate ? '~' : ''}${p.commute_minutes} min`;
      if (p.commute_is_estimate) span.className = 'italic text-base-content/60';
      tdCommute.appendChild(span);
    } else {
      tdCommute.textContent = '—';
    }
    tr.appendChild(tdCommute);

    // walkability (tooltip explains how the score is worked out)
    const tdWalk = document.createElement('td');
    if (p.walkability_rating !== null && p.walkability_rating !== undefined) {
      const wrap = document.createElement('span');
      wrap.className = 'tooltip-wrap cursor-help';
      let tip = 'Score out of 10 for shops/cafes within an easy (~15 min) walk.';
      if (p.walkability_basis) tip += ' ' + p.walkability_basis;
      wrap.dataset.tooltip = tip;
      const inner = document.createElement('span');
      inner.textContent = `${p.walkability_is_estimate ? '~' : ''}${p.walkability_rating}`;
      if (p.walkability_is_estimate) inner.className = 'italic text-base-content/60';
      wrap.appendChild(inner);
      tdWalk.appendChild(wrap);
    } else {
      tdWalk.textContent = '—';
    }
    tr.appendChild(tdWalk);

    // next inspection (date on top, registered toggle below)
    const tdInspection = document.createElement('td');
    const inspDate = document.createElement('div');
    if (p.next_inspection_at) {
      const d = new Date(p.next_inspection_at);
      const span = document.createElement('span');
      if (isNaN(d.getTime())) {
        span.textContent = p.next_inspection_at;
      } else {
        span.textContent = d.toLocaleString('en-AU', {
          weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
        });
        const hoursAway = (d - new Date()) / 36e5;
        if (hoursAway < 0) span.className = 'text-base-content/50';
        else if (hoursAway <= 48) span.className = 'text-primary font-semibold';
      }
      inspDate.appendChild(span);
    } else {
      inspDate.textContent = '—';
    }
    tdInspection.appendChild(inspDate);
    const regWrap = document.createElement('div');
    regWrap.className = 'mt-1';
    regWrap.appendChild(registeredToggle(p));
    tdInspection.appendChild(regWrap);
    tr.appendChild(tdInspection);

    // pros / cons
    tr.appendChild(clampCell(p.pros, 'min-w-[220px]'));
    tr.appendChild(clampCell(p.cons, 'min-w-[220px]'));

    // status badge — clickable dropdown to change status in-place
    const tdStatus = document.createElement('td');
    tdStatus.appendChild(statusDropdown(p));
    tr.appendChild(tdStatus);

    tbody.appendChild(tr);
  }
}

function propertyCard(p) {
  const card = document.createElement('article');
  card.className = 'card bg-base-100 border border-base-300 rounded-box overflow-hidden shadow-sm';

  const header = document.createElement('div');
  header.className = 'relative bg-base-200';
  if (p.thumbnail_path) {
    const img = document.createElement('img');
    img.className = 'w-full h-48 object-cover block';
    img.src = p.thumbnail_path;
    img.alt = p.street_address || 'Property photo';
    header.appendChild(img);
  } else {
    const ph = document.createElement('div');
    ph.className = 'h-48 flex items-center justify-center text-sm text-primary bg-primary/10';
    ph.textContent = 'No photo';
    header.appendChild(ph);
  }

  const badges = document.createElement('div');
  badges.className = 'absolute bottom-3 right-3 flex flex-wrap justify-end gap-1.5';
  const statusWrap = statusDropdown(p);
  statusWrap.querySelector('button').classList.add('shadow-sm');
  const rank = document.createElement('span');
  rank.className = 'tooltip-wrap cursor-help';
  rank.dataset.tooltip = p.suitability_basis || 'No breakdown available.';
  const rankInner = document.createElement('span');
  rankInner.className = 'badge badge-soft shadow-sm ' + (
    p.suitability_rating !== null && p.suitability_rating !== undefined
      ? suitabilityBadgeClass(p.suitability_rating)
      : 'badge-neutral'
  );
  rankInner.textContent = p.suitability_rating !== null && p.suitability_rating !== undefined
    ? `${p.suitability_rating}/10`
    : '—';
  rank.appendChild(rankInner);
  badges.appendChild(statusWrap);
  badges.appendChild(rank);
  header.appendChild(badges);

  // favourite star, pinned to the top-left of the card image
  const favWrap = document.createElement('div');
  favWrap.className = 'absolute top-2.5 left-2.5 bg-base-100/80 rounded-full w-9 h-9 flex items-center justify-center shadow-sm';
  favWrap.appendChild(favouriteToggle(p));
  header.appendChild(favWrap);

  card.appendChild(header);

  const body = document.createElement('div');
  body.className = 'card-body p-4 gap-3';

  const topLine = document.createElement('div');
  topLine.className = 'flex items-start justify-between gap-3';
  const price = document.createElement('div');
  price.className = 'text-lg font-semibold';
  price.textContent = `${fmtMoney(p.rental_price_weekly)} / wk`;
  topLine.appendChild(price);
  body.appendChild(topLine);

  const addressWrap = document.createElement('div');
  addressWrap.appendChild(addressDropdown(p,
    'inline-flex max-w-full items-center font-semibold underline decoration-dotted text-base-content hover:text-primary cursor-pointer'));
  const suburb = document.createElement('div');
  suburb.className = 'text-xs text-base-content/60 mt-0.5';
  suburb.textContent = p.suburb || '—';
  addressWrap.appendChild(suburb);
  body.appendChild(addressWrap);

  const statsRow = document.createElement('div');
  statsRow.className = 'flex flex-wrap items-center gap-x-3 gap-y-1 text-base-content/70';
  const stats = statItem('bed', p.bedrooms) + statItem('bath', p.bathrooms) + statItem('car', p.parking);
  statsRow.innerHTML = `${stats || '<span class="text-xs">—</span>'}<span class="text-xs font-medium">${PROPERTY_TYPE_LABELS[p.property_type] || '—'}</span>`;
  body.appendChild(statsRow);

  const facts = document.createElement('div');
  facts.className = 'grid grid-cols-2 gap-x-4 gap-y-2 text-xs';
  facts.appendChild(cardFact('Floor', p.floor_area_sqm ? `${p.floor_area_sqm} m²` : '—'));
  facts.appendChild(cardFact('Land', p.land_area_sqm ? `${p.land_area_sqm} m²` : '—'));
  facts.appendChild(cardFact('Flooring', FLOORING_LABELS[p.flooring_type] || '—'));
  facts.appendChild(cardFact('AC', p.ac_type || '—'));
  facts.appendChild(cardFact('Commute', p.commute_minutes !== null && p.commute_minutes !== undefined ? `${p.commute_is_estimate ? '~' : ''}${p.commute_minutes} min` : '—'));
  facts.appendChild(cardFact('Walk', p.walkability_rating !== null && p.walkability_rating !== undefined ? `${p.walkability_is_estimate ? '~' : ''}${p.walkability_rating}/10` : '—'));
  facts.appendChild(cardFact('CBD', p.cbd_distance_km != null ? `${p.cbd_distance_km} km` : '—'));
  body.appendChild(facts);

  const inspectionRow = document.createElement('div');
  inspectionRow.className = 'flex items-center justify-between gap-2';
  const inspWhen = document.createElement('span');
  inspWhen.className = 'text-xs font-medium text-primary';
  inspWhen.textContent = p.next_inspection_at ? `Inspection ${formatInspection(p.next_inspection_at)}` : '';
  inspectionRow.appendChild(inspWhen);
  inspectionRow.appendChild(registeredToggle(p));
  body.appendChild(inspectionRow);

  const actions = document.createElement('div');
  actions.className = 'card-actions items-center justify-between pt-1';
  const details = document.createElement('details');
  details.className = 'group flex-1';
  const summary = document.createElement('summary');
  summary.className = 'btn btn-ghost btn-xs px-0 min-h-0 h-auto text-primary list-none cursor-pointer';
  summary.textContent = 'Show details';
  details.appendChild(summary);
  const detailBody = document.createElement('div');
  detailBody.className = 'mt-3 grid gap-2 text-xs';
  detailBody.appendChild(cardTextBlock('Outdoor', p.outdoor_description));
  detailBody.appendChild(cardTextBlock('Pros', p.pros));
  detailBody.appendChild(cardTextBlock('Cons', p.cons));
  details.appendChild(detailBody);
  actions.appendChild(details);

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'btn btn-outline btn-xs';
  editBtn.textContent = 'Edit';
  editBtn.addEventListener('click', () => openModal(p));
  actions.appendChild(editBtn);
  body.appendChild(actions);

  card.appendChild(body);
  return card;
}

function cardFact(label, value) {
  const item = document.createElement('div');
  const labelEl = document.createElement('div');
  labelEl.className = 'text-base-content/50';
  labelEl.textContent = label;
  const valueEl = document.createElement('div');
  valueEl.className = 'font-medium truncate';
  valueEl.textContent = value;
  item.appendChild(labelEl);
  item.appendChild(valueEl);
  return item;
}

function cardTextBlock(label, text) {
  const block = document.createElement('div');
  const labelEl = document.createElement('div');
  labelEl.className = 'font-medium text-base-content/60';
  labelEl.textContent = label;
  const valueEl = document.createElement('div');
  valueEl.className = 'text-base-content/80 whitespace-pre-line';
  valueEl.textContent = text || '—';
  block.appendChild(labelEl);
  block.appendChild(valueEl);
  return block;
}

function formatInspection(value) {
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString('en-AU', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  });
}

function td(text) {
  const el = document.createElement('td');
  el.textContent = text;
  return el;
}

// Cell with a 3-line clamp at 260px wide (Tailwind's line-clamp-3 utility);
// hovering reveals the full text via the tooltip component (see
// .tooltip-wrap usage below). The tooltip-wrap (outer) and the clamped inner
// div must be separate elements — line-clamp's overflow:hidden would clip
// the tooltip popover if they were combined on one element, since the
// popover positions itself outside that box.
function clampCell(text, className = '') {
  const el = document.createElement('td');
  if (className) el.className = className;
  if (!text) {
    el.textContent = '—';
    return el;
  }
  const wrap = document.createElement('div');
  wrap.className = 'tooltip-wrap cursor-help';
  wrap.dataset.tooltip = text;
  const inner = document.createElement('div');
  inner.className = 'line-clamp-3 max-w-[260px] whitespace-pre-line text-[12.5px] leading-snug';
  inner.textContent = text;
  wrap.appendChild(inner);
  el.appendChild(wrap);
  return el;
}

// --- sorting ---
document.querySelectorAll('th[data-sort]').forEach((th) => {
  th.addEventListener('click', () => {
    const col = th.dataset.sort;
    if (state.sort === col) {
      state.order = state.order === 'asc' ? 'desc' : 'asc';
    } else {
      state.sort = col;
      state.order = 'asc';
    }
    loadProperties();
  });
});

searchInput.addEventListener('input', (e) => {
  state.search = e.target.value;
  render();
});

statusFilter.addEventListener('change', (e) => {
  state.status = e.target.value;
  loadProperties();
});

hideArchivedToggle.addEventListener('change', (e) => {
  state.hideArchived = e.target.checked;
  render();
});

function updateDistanceLabel() {
  distanceLabel.textContent = state.maxDistance >= DISTANCE_MAX ? 'Any' : `${state.maxDistance} km`;
}
distanceFilter.addEventListener('input', (e) => {
  state.maxDistance = Number(e.target.value);
  updateDistanceLabel();
  render();
});
updateDistanceLabel();

viewModeInputs.forEach((input) => {
  input.addEventListener('change', (e) => {
    if (!e.target.checked) return;
    state.view = e.target.value;
    render();
  });
});

// --- modal ---
const modalBackdrop = document.getElementById('modalBackdrop');
const modalTitle = document.getElementById('modalTitle');
const propertyForm = document.getElementById('propertyForm');
const deleteBtn = document.getElementById('deleteBtn');
let editingProperty = null; // the property currently open in the modal (for null = new)

const FIELDS = [
  'street_address', 'suburb', 'state', 'postcode',
  'rental_price_weekly', 'bedrooms', 'bathrooms', 'parking',
  'property_type', 'flooring_type', 'ac_type', 'status',
  'floor_area_sqm', 'land_area_sqm',
  'commute_minutes', 'walkability_rating', 'walkability_basis',
  'suitability_rating', 'suitability_basis', 'next_inspection_at',
  'listing_url', 'thumbnail_path', 'floorplan_path',
  'outdoor_description', 'pros', 'cons', 'notes',
];

function openModal(property) {
  editingProperty = property || null;
  propertyForm.reset();
  document.getElementById('f_id').value = property?.id || '';
  modalTitle.textContent = property ? 'Edit property' : 'Add property manually';
  deleteBtn.hidden = !property;

  for (const field of FIELDS) {
    const el = document.getElementById('f_' + field);
    if (el) el.value = property?.[field] ?? '';
  }
  document.getElementById('f_commute_is_estimate').checked = property ? !!property.commute_is_estimate : true;
  document.getElementById('f_walkability_is_estimate').checked = property ? !!property.walkability_is_estimate : true;
  document.getElementById('f_inspection_registered').checked = property ? !!property.inspection_registered : false;
  if (!property) document.getElementById('f_status').value = 'considering';

  setImagePreview('f_thumbnail_preview', 'f_thumbnail_preview_empty', property?.thumbnail_path);
  setImagePreview('f_floorplan_preview', 'f_floorplan_preview_empty', property?.floorplan_path);

  modalBackdrop.classList.add('modal-open');
}

// Shows the actual image (photo or floorplan) in the modal when a path is
// set, otherwise shows the "No photo"/"No floorplan" placeholder text.
function setImagePreview(imgId, emptyId, path) {
  const img = document.getElementById(imgId);
  const empty = document.getElementById(emptyId);
  if (path) {
    img.src = path;
    img.hidden = false;
    empty.hidden = true;
  } else {
    img.hidden = true;
    img.removeAttribute('src');
    empty.hidden = false;
  }
}

function closeModal() {
  modalBackdrop.classList.remove('modal-open');
}

document.getElementById('addManualBtn').addEventListener('click', () => openModal(null));

// Settings → Copy JSON: fetch the full properties array straight from the API
// (the same object the Network tab shows for /api/properties) and copy it to
// the clipboard, formatted, for pasting into other tools/LLMs.
const copyJsonBtn = document.getElementById('copyJsonBtn');
const settingsDropdown = document.getElementById('settingsDropdown');
if (copyJsonBtn) {
  copyJsonBtn.addEventListener('click', async () => {
    const original = copyJsonBtn.textContent;
    try {
      const res = await fetch('/api/properties');
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
      copyJsonBtn.textContent = `Copied ${data.length} properties ✓`;
      setTimeout(() => {
        copyJsonBtn.textContent = original;
        settingsDropdown.removeAttribute('open');
      }, 1200);
    } catch (err) {
      settingsDropdown.removeAttribute('open');
      alert('Copy failed: ' + err.message);
    }
  });
}
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('cancelBtn').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

propertyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('f_id').value;
  const payload = {};
  for (const field of FIELDS) {
    const el = document.getElementById('f_' + field);
    if (!el) continue;
    let val = el.value;
    if (val === '') { payload[field] = null; continue; }
    if (['rental_price_weekly', 'bedrooms', 'bathrooms', 'parking', 'floor_area_sqm', 'land_area_sqm', 'commute_minutes', 'walkability_rating', 'suitability_rating'].includes(field)) {
      val = Number(val);
    }
    payload[field] = val;
  }
  payload.commute_is_estimate = document.getElementById('f_commute_is_estimate').checked;
  payload.walkability_is_estimate = document.getElementById('f_walkability_is_estimate').checked;
  const registered = document.getElementById('f_inspection_registered').checked;
  payload.inspection_registered = registered;
  // Keep the original registration date if it was already registered; only
  // stamp "now" when this save is what turns it on.
  payload.inspection_registered_at = registered
    ? (editingProperty?.inspection_registered ? editingProperty.inspection_registered_at : new Date().toISOString())
    : null;

  const url = id ? `/api/properties/${id}` : '/api/properties';
  const method = id ? 'PUT' : 'POST';
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    alert('Failed to save: ' + (err.error || res.statusText));
    return;
  }
  closeModal();
  loadProperties();
});

deleteBtn.addEventListener('click', async () => {
  const id = document.getElementById('f_id').value;
  if (!id) return;
  if (!confirm('Delete this property?')) return;
  await fetch(`/api/properties/${id}`, { method: 'DELETE' });
  closeModal();
  loadProperties();
});

loadMeta();
loadProperties();

// --- compare modal ---
const compareBackdrop = document.getElementById('compareBackdrop');
const compareBody = document.getElementById('compareBody');
const compareState = { a: '', b: '' };

// Builds a thumbnail-aware property picker inside `container`. Calls
// onChange(id) whenever the selection changes.
function buildPropertyPicker(container, onChange) {
  container.innerHTML = '';
  const properties = [...state.properties].sort((a, b) =>
    (a.street_address || '').localeCompare(b.street_address || ''));

  // Wrapper is relative so the absolute panel positions against it, and
  // overflow-visible so the panel isn't clipped by the grid cell.
  const wrap = document.createElement('div');
  wrap.className = 'relative';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-base-300 bg-base-100 hover:border-primary text-sm text-left transition-colors';

  const paintBtn = (id) => {
    btn.innerHTML = '';
    const p = properties.find((x) => String(x.id) === id);
    if (p) {
      if (p.thumbnail_path) {
        const img = document.createElement('img');
        img.src = p.thumbnail_path;
        img.className = 'w-12 h-9 object-cover rounded shrink-0 bg-base-200';
        btn.appendChild(img);
      } else {
        const ph = document.createElement('div');
        ph.className = 'w-12 h-9 rounded shrink-0 bg-primary/10 flex items-center justify-center text-[9px] text-primary';
        ph.textContent = 'no photo';
        btn.appendChild(ph);
      }
      const label = document.createElement('span');
      label.className = 'flex-1 truncate font-medium';
      label.textContent = [p.street_address, p.suburb].filter(Boolean).join(', ');
      btn.appendChild(label);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'flex-1 text-base-content/40';
      placeholder.textContent = 'Select a property…';
      btn.appendChild(placeholder);
    }
    const chevron = document.createElement('span');
    chevron.className = 'shrink-0 text-base-content/40';
    chevron.innerHTML = ICONS.chevronDown;
    btn.appendChild(chevron);
  };
  paintBtn('');

  // Panel lives inside the modal DOM (not body) so modal scroll handles it
  // naturally and there are no z-index / event-capture conflicts.
  const panel = document.createElement('ul');
  panel.className = 'absolute top-full left-0 right-0 mt-1 rounded-box bg-base-100 border border-base-300 shadow-lg z-50 hidden overflow-y-auto';
  panel.style.maxHeight = '260px';

  for (const p of properties) {
    const li = document.createElement('li');
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'flex items-center gap-2.5 w-full px-3 py-2 text-left hover:bg-base-200 text-sm';
    if (p.thumbnail_path) {
      const img = document.createElement('img');
      img.src = p.thumbnail_path;
      img.className = 'w-12 h-9 object-cover rounded shrink-0 bg-base-200';
      item.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'w-12 h-9 rounded shrink-0 bg-primary/10 flex items-center justify-center text-[9px] text-primary';
      ph.textContent = 'no photo';
      item.appendChild(ph);
    }
    const label = document.createElement('span');
    label.className = 'flex-1 truncate';
    label.textContent = [p.street_address, p.suburb].filter(Boolean).join(', ');
    item.appendChild(label);
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      panel.classList.add('hidden');
      paintBtn(String(p.id));
      onChange(String(p.id));
    });
    li.appendChild(item);
    panel.appendChild(li);
  }

  let open = false;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    open = !open;
    panel.classList.toggle('hidden', !open);
  });

  // Close on outside click
  document.addEventListener('click', () => {
    if (!open) return;
    open = false;
    panel.classList.add('hidden');
  });

  wrap.appendChild(btn);
  wrap.appendChild(panel);
  container.appendChild(wrap);
}

function openCompareModal() {
  buildPropertyPicker(document.getElementById('comparePickerA'), (id) => {
    compareState.a = id;
    renderCompare();
  });
  buildPropertyPicker(document.getElementById('comparePickerB'), (id) => {
    compareState.b = id;
    renderCompare();
  });
  renderCompare();
  compareBackdrop.classList.add('modal-open');
}

function closeCompareModal() {
  closeAddressMenu();
  compareBackdrop.classList.remove('modal-open');
}

function renderCompare() {
  const idA = compareState.a;
  const idB = compareState.b;
  const pA = state.properties.find((p) => String(p.id) === idA) || null;
  const pB = state.properties.find((p) => String(p.id) === idB) || null;

  if (!pA && !pB) {
    compareBody.innerHTML = '<p class="text-center text-base-content/50 py-8 text-sm">Select two properties above to compare them.</p>';
    return;
  }

  const grid = document.createElement('div');
  grid.className = 'grid grid-cols-2 gap-x-0 gap-y-0 relative';

  // vertical centre rule between the two columns
  const vRule = document.createElement('div');
  vRule.className = 'absolute inset-y-0 left-1/2 w-px bg-base-300 pointer-events-none';
  grid.appendChild(vRule);

  // helper: section row — spans full grid width as a divider label; bg covers the v-rule
  function sectionDivider(label) {
    const div = document.createElement('div');
    div.className = 'col-span-2 mt-4 mb-0 text-xs font-semibold uppercase tracking-wide text-base-content/40 border-b border-base-300 pb-1 relative bg-base-100 z-10';
    div.textContent = label;
    return div;
  }

  // left/right padding so content doesn't hug the centre line
  const PAD_L = 'pr-5';
  const PAD_R = 'pl-5';

  // helper: a cell for one side; null property shows a placeholder
  // side: 'l' or 'r' — adds inner padding away from the centre rule
  function sideCell(content, side = 'l') {
    const div = document.createElement('div');
    div.className = `min-h-[2rem] pt-3 pb-1 ${side === 'l' ? PAD_L : PAD_R}`;
    if (content === null) {
      div.innerHTML = '<span class="text-base-content/30 text-xs">—</span>';
    } else {
      div.appendChild(content);
    }
    return div;
  }

  // header block for one property
  function headerBlock(p) {
    if (!p) return null;
    const wrap = document.createElement('div');
    wrap.className = 'flex flex-col gap-2';

    if (p.thumbnail_path) {
      const img = document.createElement('img');
      img.src = p.thumbnail_path;
      img.alt = p.street_address || '';
      img.className = 'w-full h-40 object-cover rounded-lg bg-base-200';
      wrap.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'w-full h-40 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs';
      ph.textContent = 'No photo';
      wrap.appendChild(ph);
    }

    const addr = document.createElement('div');
    addr.className = 'font-semibold leading-snug';
    addr.textContent = [p.street_address, p.suburb].filter(Boolean).join(', ');
    wrap.appendChild(addr);

    const meta = document.createElement('div');
    meta.className = 'flex flex-wrap gap-2 text-sm';

    const price = document.createElement('span');
    price.className = 'font-medium';
    price.textContent = p.rental_price_weekly ? `$${p.rental_price_weekly}/wk` : '—';
    meta.appendChild(price);

    if (p.commute_minutes !== null && p.commute_minutes !== undefined) {
      const commute = document.createElement('span');
      commute.className = 'badge badge-soft badge-neutral badge-sm';
      commute.textContent = `${p.commute_is_estimate ? '~' : ''}${p.commute_minutes} min commute`;
      meta.appendChild(commute);
    }

    if (p.suitability_rating !== null && p.suitability_rating !== undefined) {
      const suit = document.createElement('span');
      suit.className = `badge badge-soft badge-sm ${suitabilityBadgeClass(p.suitability_rating)}`;
      suit.textContent = `${p.suitability_rating}/10`;
      meta.appendChild(suit);
    }

    wrap.appendChild(meta);
    return wrap;
  }

  // text section cell
  function textCell(text) {
    if (!text) return null;
    const div = document.createElement('div');
    div.className = 'text-xs text-base-content/80 whitespace-pre-line leading-relaxed';
    div.textContent = text;
    return div;
  }

  // walkability cell
  function walkCell(p) {
    if (!p) return null;
    const div = document.createElement('div');
    div.className = 'text-xs text-base-content/80';
    if (p.walkability_rating !== null && p.walkability_rating !== undefined) {
      const score = document.createElement('div');
      score.className = 'font-semibold mb-0.5';
      score.textContent = `${p.walkability_is_estimate ? '~' : ''}${p.walkability_rating}/10`;
      div.appendChild(score);
      if (p.walkability_basis) {
        const basis = document.createElement('div');
        basis.className = 'text-base-content/60';
        basis.textContent = p.walkability_basis;
        div.appendChild(basis);
      }
    } else {
      div.innerHTML = '<span class="text-base-content/30">—</span>';
    }
    return div;
  }

  // render header row
  grid.appendChild(sideCell(headerBlock(pA), 'l'));
  grid.appendChild(sideCell(headerBlock(pB), 'r'));

  // pros
  grid.appendChild(sectionDivider('Pros'));
  grid.appendChild(sideCell(textCell(pA?.pros), 'l'));
  grid.appendChild(sideCell(textCell(pB?.pros), 'r'));

  // cons
  grid.appendChild(sectionDivider('Cons'));
  grid.appendChild(sideCell(textCell(pA?.cons), 'l'));
  grid.appendChild(sideCell(textCell(pB?.cons), 'r'));

  // suitability basis
  if ((pA?.suitability_basis) || (pB?.suitability_basis)) {
    grid.appendChild(sectionDivider('Suitability'));
    grid.appendChild(sideCell(textCell(pA?.suitability_basis), 'l'));
    grid.appendChild(sideCell(textCell(pB?.suitability_basis), 'r'));
  }

  // walkability
  grid.appendChild(sectionDivider('Walkability'));
  grid.appendChild(sideCell(walkCell(pA), 'l'));
  grid.appendChild(sideCell(walkCell(pB), 'r'));

  // notes
  if ((pA?.notes) || (pB?.notes)) {
    grid.appendChild(sectionDivider('Notes'));
    grid.appendChild(sideCell(textCell(pA?.notes), 'l'));
    grid.appendChild(sideCell(textCell(pB?.notes), 'r'));
  }

  compareBody.innerHTML = '';
  compareBody.appendChild(grid);
}

document.getElementById('compareBtn').addEventListener('click', openCompareModal);
document.getElementById('compareClose').addEventListener('click', closeCompareModal);
compareBackdrop.addEventListener('click', (e) => {
  if (e.target === compareBackdrop) closeCompareModal();
});

// --- floating tooltip ---
// A single shared element appended to <body> and positioned with
// `position: fixed` via getBoundingClientRect, rather than a CSS ::after
// pseudo-element anchored inside the table. The table-wrap container needs
// overflow-x:auto to scroll horizontally, which also clips any
// absolutely-positioned descendant that pokes outside its box — most
// noticeably the top row, where a tooltip opening upward had nowhere to go
// and got cut off. Living in <body> sidesteps that entirely, and the
// position is recalculated on every hover so it also flips below the cell
// (or shifts horizontally) whenever it would otherwise run off the edge of
// the window, not just the table.
let tooltipEl = null;
let activeTooltipTarget = null;
// Touch devices have no hover, so a tap both flashes the tooltip (via the
// synthetic mouseover) and bubbles a click to the row's openModal handler.
// On these devices we instead toggle the tooltip on tap and swallow the click.
const isTouchDevice = window.matchMedia('(hover: none)').matches;
function getTooltipEl() {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'fixed z-50 max-w-[260px] w-max whitespace-pre-line rounded-lg bg-neutral text-neutral-content text-xs font-normal leading-relaxed px-3 py-1.5 shadow-lg pointer-events-none transition-opacity opacity-0 invisible';
    document.body.appendChild(tooltipEl);
  }
  return tooltipEl;
}

function showTooltip(target) {
  const text = target.dataset.tooltip;
  if (!text) return;
  const tip = getTooltipEl();
  tip.textContent = text;
  tip.classList.remove('opacity-0', 'invisible');
  activeTooltipTarget = target;

  const margin = 8;
  const anchor = target.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();

  let top = anchor.top - tipRect.height - margin;
  if (top < margin) {
    // not enough room above (e.g. the table's top row) — show it below instead
    top = anchor.bottom + margin;
  }

  let left = anchor.left;
  const maxLeft = window.innerWidth - tipRect.width - margin;
  left = Math.min(left, maxLeft);
  left = Math.max(left, margin);

  tip.style.top = `${top}px`;
  tip.style.left = `${left}px`;
}

function hideTooltip() {
  if (tooltipEl) tooltipEl.classList.add('opacity-0', 'invisible');
  activeTooltipTarget = null;
}

if (isTouchDevice) {
  // Tap to toggle the tooltip. Captured at the document so stopPropagation
  // runs before the click reaches the row's openModal handler.
  document.addEventListener('click', (e) => {
    const wrap = e.target.closest('.tooltip-wrap');
    if (wrap) {
      e.preventDefault();
      e.stopPropagation();
      if (activeTooltipTarget === wrap) hideTooltip();
      else showTooltip(wrap);
    } else if (activeTooltipTarget) {
      // tapping anywhere else dismisses an open tooltip
      hideTooltip();
    }
  }, true);
} else {
  document.addEventListener('mouseover', (e) => {
    const wrap = e.target.closest('.tooltip-wrap');
    if (wrap) showTooltip(wrap);
  });

  document.addEventListener('mouseout', (e) => {
    const wrap = e.target.closest('.tooltip-wrap');
    if (wrap) hideTooltip();
  });
}
