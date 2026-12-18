// End-to-end browser QA for TravelMate (real backend + Vite dev server).
// Usage: DEMO_PASSWORD=<operator demo password> node frontend/scripts/qa.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOTS_DIR = path.resolve(__dirname, '../screenshots');
const BASE_URL = 'http://127.0.0.1:5173';
const CHROME = process.env.CHROME_PATH || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((candidate) => fs.existsSync(candidate));
if (!CHROME) throw new Error('No Chrome/Edge browser found. Set CHROME_PATH to a Chromium executable.');
const DEMO_PASSWORD = process.env.DEMO_PASSWORD;
if (!DEMO_PASSWORD) throw new Error('DEMO_PASSWORD env var is required');
const MAYA_PASSWORD = 'TravelMate!2026';

fs.mkdirSync(SHOTS_DIR, { recursive: true });

const checks = [];
const notes = [];
const expectedScreenshots = [
  'home-desktop.png', 'tours-desktop.png', 'tour-detail-desktop.png', 'transport-desktop.png',
  'companions-desktop.png', 'trips-desktop.png', 'profile-desktop.png', 'auth-desktop.png',
  'home-mobile.png', 'tours-mobile.png',
];

function record(name, ok, detail = '') {
  const clean = String(detail).replace(/\s+/g, ' ').slice(0, 600);
  checks.push({ name, ok: Boolean(ok), detail: clean });
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${name}${clean ? ` | ${clean}` : ''}`);
}

async function step(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail ?? '');
    return { ok: true, value: detail };
  } catch (error) {
    record(name, false, error?.message || String(error));
    return { ok: false, error };
  }
}

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
const apiErrors = [];
let currentStep = 'startup';

function setStep(label) {
  currentStep = label;
  console.log(`\n=== ${label} ===`);
}

async function settle(page, ms = 350) {
  await page.waitForTimeout(ms);
}

async function settleImages(page, capMs = 4000) {
  await page.evaluate(async (cap) => {
    const pending = Array.from(document.images).filter((img) => !img.complete);
    if (pending.length === 0) return;
    await Promise.race([
      Promise.all(
        pending.map(
          (img) =>
            new Promise((resolve) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
            }),
        ),
      ),
      new Promise((resolve) => setTimeout(resolve, cap)),
    ]);
  }, capMs);
}

async function shot(page, name) {
  await settleImages(page);
  await settle(page, 300);
  await page.screenshot({ path: path.join(SHOTS_DIR, name) });
  const size = fs.statSync(path.join(SHOTS_DIR, name)).size;
  if (size < 2000) throw new Error(`Screenshot ${name} looks empty (${size} bytes)`);
  return `${name} (${size} bytes)`;
}

async function measureOverflow(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    const body = document.body;
    const vw = window.innerWidth;
    const scrollWidth = Math.max(de.scrollWidth, body ? body.scrollWidth : 0);
    const offenders = [];
    if (scrollWidth > vw + 1) {
      for (const el of document.querySelectorAll('body *')) {
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (style.position === 'fixed' || style.display === 'none' || style.visibility === 'hidden') continue;
        if (rect.width > 1 && rect.right > vw + 1) {
          const cls = String(el.className || '').split(' ').filter(Boolean).slice(0, 2).join('.');
          offenders.push(`${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''} right=${Math.round(rect.right)}`);
          if (offenders.length >= 6) break;
        }
      }
    }
    return { vw, vh: window.innerHeight, scrollWidth, docScrollWidth: de.scrollWidth, bodyScrollWidth: body?.scrollWidth, offenders };
  });
}

async function checkOverflow(page, label) {
  await settle(page, 300);
  const m = await measureOverflow(page);
  const ok = m.scrollWidth <= m.vw + 1;
  record(
    `No horizontal overflow — ${label} @ ${m.vw}x${m.vh}`,
    ok,
    `scrollWidth=${m.scrollWidth}, innerWidth=${m.vw}${m.offenders.length ? `, offenders: ${m.offenders.join('; ')}` : ''}`,
  );
  return ok;
}

async function auditA11y(page, label) {
  const res = await page.evaluate(() => {
    const isHidden = (el) => {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden') return true;
      const r = el.getBoundingClientRect();
      return r.width === 0 && r.height === 0;
    };
    const cleanText = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
    const ariaName = (el) => {
      const aria = (el.getAttribute('aria-label') || '').trim();
      if (aria) return aria;
      const labelledby = el.getAttribute('aria-labelledby');
      if (labelledby) {
        const t = labelledby.split(/\s+/).map((id) => cleanText(document.getElementById(id))).join(' ').trim();
        if (t) return t;
      }
      return '';
    };

    const buttons = Array.from(document.querySelectorAll('button, [role="button"]')).filter((el) => !isHidden(el));
    const unnamedButtons = buttons
      .filter((b) => {
        const name = ariaName(b) || (b.innerText || '').replace(/\s+/g, ' ').trim() || (b.getAttribute('title') || '').trim() || (b.tagName === 'INPUT' ? b.value : '');
        return !name;
      })
      .map((b) => b.outerHTML.slice(0, 180));

    const controls = Array.from(document.querySelectorAll('input, select, textarea')).filter((c) => {
      const type = (c.getAttribute('type') || '').toLowerCase();
      if (c.tagName === 'INPUT' && ['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) return false;
      return !isHidden(c);
    });
    const unlabeled = controls
      .filter((c) => {
        if (ariaName(c)) return false;
        const labels = c.labels ? Array.from(c.labels) : [];
        return !labels.map((l) => cleanText(l)).join(' ').trim();
      })
      .map((c) => c.outerHTML.slice(0, 180));

    const h1s = Array.from(document.querySelectorAll('h1'));
    const visibleH1s = h1s.filter((h) => !isHidden(h) && cleanText(h).length > 0).map((h) => cleanText(h));
    return { buttonCount: buttons.length, unnamedButtons, controlCount: controls.length, unlabeled, h1Count: h1s.length, visibleH1s };
  });

  record(
    `a11y ${label}: every visible button has accessible text/name`,
    res.unnamedButtons.length === 0,
    `${res.buttonCount} buttons checked${res.unnamedButtons.length ? `; unnamed: ${res.unnamedButtons.join(' | ')}` : ''}`,
  );
  record(
    `a11y ${label}: every visible input has label association`,
    res.unlabeled.length === 0,
    `${res.controlCount} controls checked${res.unlabeled.length ? `; unlabeled: ${res.unlabeled.join(' | ')}` : ''}`,
  );
  record(
    `a11y ${label}: main h1 heading exists and is visible`,
    res.visibleH1s.length >= 1,
    res.visibleH1s.length ? res.visibleH1s.map((t) => `"${t}"`).join(', ') : 'no visible h1',
  );
  return res;
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
});

let passed = false;
const finalNotes = [...notes];
let fatalError = null;

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(30000);

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({ step: currentStep, url: page.url(), text: msg.text().slice(0, 500) });
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push({ step: currentStep, url: page.url(), text: (err?.stack || err?.message || String(err)).slice(0, 900) });
  });
  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || 'failed';
    failedRequests.push({ step: currentStep, url: req.url(), failure });
  });
  page.on('response', (res) => {
    if (res.url().includes('/api/') && res.status() >= 400) {
      apiErrors.push({ step: currentStep, url: res.url(), status: res.status() });
    }
  });

  let kyotoDetailPath = null;
  let newBookingRef = null;
  let pendingRef = null;
  let toursOpened = false;
  let operatorReached = false;

  try {
    // ------------------------------------------------------------------
    // 1. Auth page
    // ------------------------------------------------------------------
    setStep('Auth page');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#auth-heading');
    await settle(page, 400);
    record('Auth page renders sign-in form', (await page.locator('#auth-email').isVisible()) && (await page.locator('#auth-password').isVisible()));
    await shot(page, 'auth-desktop.png');
    await checkOverflow(page, 'Auth');
    await auditA11y(page, 'Auth');

    // ------------------------------------------------------------------
    // 2. Login as Maya
    // ------------------------------------------------------------------
    setStep('Login as Maya');
    await page.fill('#auth-email', 'maya@example.test');
    await page.fill('#auth-password', MAYA_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/', { timeout: 20000 });
    await page.waitForSelector('h1.home-hero-title');
    const greeting = (await page.locator('h1.home-hero-title').innerText()).replace(/\s+/g, ' ').trim();
    record('Maya login lands on home with personal greeting', /Where to next,?\s*Maya\?/.test(greeting), `h1: "${greeting}"; url: ${page.url()}`);
    await page.waitForSelector('.home-loading', { state: 'detached', timeout: 20000 });
    await settle(page, 400);
    record('Home dashboard loaded without error state', (await page.locator('.home-error').count()) === 0 && (await page.locator('.home-hero').isVisible()));
    const departureTitle = await page.locator('.home-departure-title').count()
      ? (await page.locator('.home-departure-title').first().innerText()).trim()
      : '';
    record('Home next departure reflects seeded tour booking', /Cox/i.test(departureTitle), `departure title: "${departureTitle}"`);
    await shot(page, 'home-desktop.png');
    await checkOverflow(page, 'Home');
    await auditA11y(page, 'Home');

    // ------------------------------------------------------------------
    // 3. Tours
    // ------------------------------------------------------------------
    setStep('Tours page');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Tours', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/tours');
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tours-grid a.tour-card');
      return cards.length >= 5 && !document.querySelector('.tour-card-skeleton');
    }, null, { timeout: 20000 });
    await settle(page, 300);
    const tourCards = page.locator('.tours-grid a.tour-card');
    const tourCardCount = await tourCards.count();
    const exploreTitles = await tourCards.locator('.tour-card-title').allInnerTexts();
    const draftHidden = !exploreTitles.some((t) => /Bandarban/i.test(t));
    const toursCountText = await page.locator('.tours-count').innerText().catch(() => '');
    record(
      'Tours page lists seeded published tour cards (draft hidden from Explore)',
      tourCardCount === 5 && draftHidden && /Showing 5 journeys\./.test(toursCountText.trim()),
      `${tourCardCount} cards; "${toursCountText.trim()}"; draft hidden=${draftHidden}; cards: ${exploreTitles.map((t) => t.trim()).join(' | ')}`,
    );
    await shot(page, 'tours-desktop.png');
    await checkOverflow(page, 'Tours');
    await auditA11y(page, 'Tours');

    // Open second tour card (Kyoto — has itinerary, not booked by Maya during seed)
    setStep('Tour detail + booking');
    const secondCard = tourCards.nth(1);
    const secondTitle = (await secondCard.locator('.tour-card-title').innerText()).trim();
    await secondCard.click();
    await page.waitForURL((url) => /^\/tours\/[0-9a-f-]{36}$/i.test(url.pathname));
    kyotoDetailPath = new URL(page.url()).pathname;
    await page.waitForFunction(() => document.querySelectorAll('.itinerary-item').length >= 3, null, { timeout: 15000 });
    await settle(page, 350);
    const detailH1 = (await page.locator('h1').first().innerText()).trim();
    const dayBadges = await page.locator('.itinerary-day-badge').allInnerTexts();
    const itineraryTitles = await page.locator('.itinerary-title').allInnerTexts();
    record(
      'Tour detail opens second card with itinerary',
      detailH1 === secondTitle && dayBadges.length === 3,
      `h1: "${detailH1}", days: ${dayBadges.map((d) => d.trim()).join(', ')}, stops: ${itineraryTitles.map((t) => t.trim()).join(' / ')}`,
    );
    await shot(page, 'tour-detail-desktop.png');
    await checkOverflow(page, 'Tour Detail');
    await auditA11y(page, 'Tour Detail');

    const participantsBefore = await page.locator('#tour-participants').inputValue();
    await page.getByRole('button', { name: 'Book tour', exact: true }).click();
    await page.waitForSelector('.tour-booked', { timeout: 15000 });
    await page.waitForFunction(() => (document.querySelector('.tour-booking-seats .muted')?.textContent || '').includes('1 / 12 booked'), null, { timeout: 15000 });
    const bookedText = (await page.locator('.tour-booked').innerText()).replace(/\s+/g, ' ').trim();
    const seatsBookedText = (await page.locator('.tour-booking-seats .muted').innerText()).trim();
    record(
      'Book 1 participant on tour via UI shows confirmation and refreshed seats',
      participantsBefore === '1' && /You're booked/i.test(bookedText) && /1\s*traveler/i.test(bookedText) && seatsBookedText.includes('1 / 12 booked'),
      `participants=${participantsBefore}; status="${bookedText.slice(0, 140)}"; seats="${seatsBookedText}"`,
    );

    // ------------------------------------------------------------------
    // 4. Transport
    // ------------------------------------------------------------------
    setStep('Transport page');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Transport', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/transport');
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tp-schedule-card:not(.tp-schedule-card-skeleton)');
      return cards.length >= 3 && document.querySelector('.tp-results')?.getAttribute('aria-busy') !== 'true';
    }, null, { timeout: 20000 });
    await page.fill('#tp-search-origin', 'Dhaka');
    await page.fill('#tp-search-destination', 'Sylhet');
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await page.waitForFunction(() => {
      const res = document.querySelector('.tp-results');
      const cards = document.querySelectorAll('.tp-schedule-card:not(.tp-schedule-card-skeleton)');
      return res?.getAttribute('aria-busy') === 'false' && cards.length === 1 && /Dhaka/.test(cards[0].textContent || '') && /Sylhet/.test(cards[0].textContent || '');
    }, null, { timeout: 15000 });
    await settle(page, 350);
    const scheduleText = (await page.locator('.tp-schedule-card').first().innerText()).replace(/\s+/g, ' ').trim();
    record('Transport search filters schedules (Dhaka → Sylhet)', /Dhaka/i.test(scheduleText) && /Sylhet/i.test(scheduleText) && /Train/i.test(scheduleText), scheduleText.slice(0, 180));
    await shot(page, 'transport-desktop.png');
    await checkOverflow(page, 'Transport');
    await auditA11y(page, 'Transport');

    setStep('Transport seat booking');
    await page.locator('.tp-schedule-card').first().getByRole('button').click();
    const seatDialog = page.getByRole('dialog');
    await seatDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => document.querySelectorAll('.tp-seat').length >= 10, null, { timeout: 15000 });
    await auditA11y(page, 'Transport seat picker modal');
    const seatBtn = seatDialog.locator('.tp-seat-available').first();
    const seatLabel = await seatBtn.getAttribute('aria-label');
    const seatNumberMatch = (seatLabel || '').match(/^Seat (\d+)/);
    const seatNumber = seatNumberMatch ? seatNumberMatch[1] : null;
    await seatBtn.click();
    if (seatNumber) {
      await page.waitForFunction((num) => {
        const btn = document.querySelector(`.tp-seat[title^="Seat ${num} "]`);
        return btn && btn.getAttribute('aria-pressed') === 'true' && btn.classList.contains('tp-seat-selected');
      }, seatNumber, { timeout: 5000 });
    }
    const seatState = seatNumber
      ? await page.evaluate((num) => {
          const btn = document.querySelector(`.tp-seat[title^="Seat ${num} "]`);
          return { pressed: btn?.getAttribute('aria-pressed'), label: btn?.getAttribute('aria-label'), cls: btn?.className };
        }, seatNumber)
      : { pressed: null, label: null, cls: null };
    record(
      'Seat picker selects an available seat',
      Boolean(seatNumber) && seatState.pressed === 'true' && /selected/i.test(seatState.label || ''),
      `clicked: "${seatLabel}" -> "${seatState.label}", aria-pressed=${seatState.pressed}`,
    );
    await seatDialog.getByRole('button', { name: 'Book seats', exact: true }).click();
    await page.waitForFunction(() => /Booking BK-[A-Z0-9]+ confirmed/.test(document.querySelector('.toast-region')?.textContent || ''), null, { timeout: 20000 });
    const toastText = (await page.locator('.toast-region').innerText()).replace(/\s+/g, ' ').trim();
    const refMatch = toastText.match(/Booking (BK-[A-Z0-9]+) confirmed/);
    newBookingRef = refMatch ? refMatch[1] : null;
    record('Transport booking via UI confirms with booking reference', Boolean(newBookingRef), `toast: "${toastText.slice(0, 180)}"`);
    if (seatNumber) {
      await page.waitForFunction((num) => {
        const btn = document.querySelector(`.tp-seat[aria-label^="Seat ${num},"]`);
        return btn && btn.classList.contains('tp-seat-booked') && btn.disabled;
      }, seatNumber, { timeout: 15000 });
    }
    await seatDialog.getByRole('button', { name: 'Close', exact: true }).click();
    await seatDialog.waitFor({ state: 'detached' });
    await page.getByRole('tab', { name: /My bookings/ }).click();
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tp-booking-card:not(.tp-booking-card-skeleton)');
      return cards.length >= 2;
    }, null, { timeout: 15000 });
    await settle(page, 250);
    const bookingCards = await page.locator('.tp-booking-card').evaluateAll((cards) =>
      cards.map((card) => ({
        ref: (card.querySelector('.tp-booking-ref')?.textContent || '').trim(),
        seats: Array.from(card.querySelectorAll('.tp-seat-chips li')).map((li) => (li.textContent || '').trim()),
        status: (card.querySelector('.badge')?.textContent || '').trim(),
      })),
    );
    const seatChipToken = seatNumber ? `Seat ${seatNumber}` : '__none__';
    const newCard = bookingCards.find((c) => c.ref === newBookingRef);
    const seedTwoSeatCard = bookingCards.find((c) => c.seats.includes('Seat 5') && c.seats.includes('Seat 6'));
    record(
      'New transport booking reference appears in My bookings with seat',
      Boolean(newBookingRef) && Boolean(newCard) && newCard.seats.includes(seatChipToken) && /confirmed/i.test(newCard.status) && Boolean(seedTwoSeatCard),
      `cards=${bookingCards.map((c) => `${c.ref}[${c.seats.join('+')},${c.status}]`).join(' ; ')}`,
    );

    // ------------------------------------------------------------------
    // 5. Companions
    // ------------------------------------------------------------------
    setStep('Companions page');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Companions', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/companions');
    await page.waitForFunction(() => {
      const panel = document.querySelector('.companions-panel[aria-label="Explore trips"]');
      return panel && panel.querySelectorAll('.companions-postcard').length >= 3 && !panel.querySelector('.companions-skeleton-card');
    }, null, { timeout: 20000 });
    await settle(page, 400);
    const explorePanel = page.locator('.companions-panel[aria-label="Explore trips"]');
    const exploreCount = await explorePanel.locator('.companions-postcard').count();
    const exploreText = (await explorePanel.innerText()).replace(/\s+/g, ' ');
    record(
      'Companions explore renders seeded trips',
      exploreCount >= 3 && /Bali/.test(exploreText) && /Kyoto/.test(exploreText) && /Paris/.test(exploreText),
      `${exploreCount} postcards; Bali/Kyoto/Paris present`,
    );
    await shot(page, 'companions-desktop.png');
    await checkOverflow(page, 'Companions');
    await auditA11y(page, 'Companions explore');

    setStep('Companions apply modal');
    await page.getByRole('button', { name: 'Apply to join Kyoto', exact: true }).click();
    const applyDialog = page.getByRole('dialog', { name: 'Ask to join this trip' });
    await applyDialog.waitFor({ state: 'visible' });
    await auditA11y(page, 'Companions apply modal');
    const applyMessage = 'Hi Nusrat! Kyoto has been on my list for years — I would love to join for the temple mornings and the day trip to Nara.';
    await applyDialog.locator('textarea[name="message"]').fill(applyMessage);
    await applyDialog.getByRole('button', { name: 'Send proposal', exact: true }).click();
    await page.waitForFunction(() => /Proposal sent to the Kyoto trip/.test(document.querySelector('.toast-region')?.textContent || ''), null, { timeout: 15000 });
    await applyDialog.waitFor({ state: 'detached', timeout: 15000 });
    record('Apply modal submits a proposal and closes', true, 'toast: "Proposal sent to the Kyoto trip."');

    setStep('Companions tabs');
    await page.getByRole('tab', { name: /My trips/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.companions-panel[aria-label="My trips"]');
      return panel && !panel.querySelector('.companions-skeleton-card') && /Paris/.test(panel.textContent || '') && panel.querySelectorAll('.companions-postcard').length >= 1;
    }, null, { timeout: 15000 });
    await settle(page, 250);
    const minePanel = page.locator('.companions-panel[aria-label="My trips"]');
    const myTripsCount = await minePanel.locator('.companions-postcard').count();
    const myTripsText = (await minePanel.innerText()).replace(/\s+/g, ' ');
    const parisInboxVisible = await minePanel.locator('button[aria-label="Open proposals inbox for Paris"]').count();
    record(
      'Companions My trips tab renders hosted trip with host controls',
      myTripsCount >= 1 && /Paris/.test(myTripsText) && /Your trip/i.test(myTripsText) && parisInboxVisible === 1,
      `${myTripsCount} postcards; inbox button=${parisInboxVisible}; ${myTripsText.slice(0, 160)}`,
    );

    await page.getByRole('tab', { name: /Matches/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.companions-panel[aria-label="Matches"]');
      return panel && !panel.querySelector('.companions-skeleton-card') && panel.querySelectorAll('.companions-match').length >= 1;
    }, null, { timeout: 15000 });
    await settle(page, 250);
    const matchesPanel = page.locator('.companions-panel[aria-label="Matches"]');
    const matchesText = (await matchesPanel.innerText()).replace(/\s+/g, ' ');
    const matchCount = await matchesPanel.locator('.companions-match').count();
    record('Companions Matches tab renders scored matches', matchCount >= 1 && /Bali/.test(matchesText), `${matchCount} matches; ${matchesText.slice(0, 180)}`);

    await page.getByRole('tab', { name: /My proposals/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.companions-panel[aria-label="My proposals"]');
      return panel && !panel.querySelector('.companions-skeleton-row') && panel.querySelectorAll('.companions-proposal').length >= 2;
    }, null, { timeout: 15000 });
    await settle(page, 250);
    const proposalsPanel = page.locator('.companions-panel[aria-label="My proposals"]');
    const proposalsText = (await proposalsPanel.innerText()).replace(/\s+/g, ' ');
    const proposalCount = await proposalsPanel.locator('.companions-proposal').count();
    record(
      'Companions My proposals tab renders sent proposals',
      proposalCount >= 2 && /Bali/.test(proposalsText) && /Kyoto/.test(proposalsText) && /Pending/i.test(proposalsText),
      `${proposalCount} proposals; ${proposalsText.slice(0, 200)}`,
    );

    // ------------------------------------------------------------------
    // 6. Trips
    // ------------------------------------------------------------------
    setStep('Trips page');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Trips', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/trips');
    await page.waitForFunction(() => {
      const panel = document.querySelector('.trips-panel');
      return panel && panel.getAttribute('aria-busy') !== 'true' && /Cox.s Bazar Beach Escape/.test(panel.textContent || '');
    }, null, { timeout: 20000 });
    await settle(page, 350);
    const tripsToursText = (await page.locator('.trips-panel').innerText()).replace(/\s+/g, ' ');
    record('Trips Tours tab renders seeded tour booking', /Cox.s Bazar Beach Escape/i.test(tripsToursText) && /Travelers\s+1/i.test(tripsToursText), tripsToursText.slice(0, 180));
    await shot(page, 'trips-desktop.png');
    await checkOverflow(page, 'Trips');
    await auditA11y(page, 'Trips');

    await page.getByRole('tab', { name: /^Transport/ }).click();
    await page.waitForFunction((ref) => {
      const panel = document.querySelector('.trips-panel');
      const cards = panel ? Array.from(panel.querySelectorAll('.trips-card')) : [];
      return cards.length >= 2 && (!ref || cards.some((c) => (c.textContent || '').includes(ref)));
    }, newBookingRef, { timeout: 15000 });
    const tripsTransportText = (await page.locator('.trips-panel').innerText()).replace(/\s+/g, ' ');
    record(
      'Trips Transport tab renders transport bookings',
      Boolean(newBookingRef) && tripsTransportText.includes(newBookingRef) && /Seats\s+5,\s*6/i.test(tripsTransportText),
      `newRef ${newBookingRef} present=${Boolean(newBookingRef) && tripsTransportText.includes(newBookingRef)}; seeded 2-seat booking present=${/Seats\s+5,\s*6/i.test(tripsTransportText)}`,
    );

    await page.getByRole('tab', { name: /Custom tours/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.trips-panel');
      return panel && panel.querySelectorAll('.trips-card').length >= 2 && /Sundarbans/.test(panel.textContent || '');
    }, null, { timeout: 15000 });
    const tripsCustomText = (await page.locator('.trips-panel').innerText()).replace(/\s+/g, ' ');
    record(
      'Trips Custom tours tab renders drafts and submitted requests',
      /Sundarbans/i.test(tripsCustomText) && /Maldives/i.test(tripsCustomText) && /Draft/i.test(tripsCustomText) && /Submitted/i.test(tripsCustomText),
      tripsCustomText.slice(0, 200),
    );

    await page.getByRole('tab', { name: /Companions/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.trips-panel');
      return panel && panel.querySelectorAll('.trips-card').length >= 1 && /Paris/.test(panel.textContent || '');
    }, null, { timeout: 15000 });
    const tripsCompanionsText = (await page.locator('.trips-panel').innerText()).replace(/\s+/g, ' ');
    record('Trips Companions tab renders companion trip', /Paris/.test(tripsCompanionsText), tripsCompanionsText.slice(0, 180));

    await page.getByRole('tab', { name: /^Tours/ }).click();
    await page.waitForFunction(() => {
      const panel = document.querySelector('.trips-panel');
      return panel && /Cox.s Bazar Beach Escape/.test(panel.textContent || '');
    }, null, { timeout: 15000 });

    // ------------------------------------------------------------------
    // 7. Profile
    // ------------------------------------------------------------------
    setStep('Profile page');
    await page.locator('.profile-trigger').click();
    await page.waitForSelector('#profile-popover');
    await page.locator('#profile-popover').getByRole('link', { name: 'Profile & preferences' }).click();
    await page.waitForURL((url) => url.pathname === '/profile');
    await page.waitForFunction(() => document.querySelector('#profile-full-name')?.value === 'Maya Rahman', null, { timeout: 15000 });
    await settle(page, 350);
    const fullNameValue = await page.locator('#profile-full-name').inputValue();
    const destValue = await page.locator('#pref-destination').inputValue();
    const detailsFormVisible = await page.getByRole('button', { name: 'Save details', exact: true }).isVisible();
    const prefsFormVisible = await page.getByRole('button', { name: 'Save preferences', exact: true }).isVisible();
    const passwordFormVisible = await page.locator('#password-current').isVisible();
    record(
      'Profile page renders profile, preferences and password forms',
      fullNameValue === 'Maya Rahman' && detailsFormVisible && prefsFormVisible && passwordFormVisible && destValue === 'Bali',
      `fullName="${fullNameValue}", pref.destination="${destValue}", forms visible=${detailsFormVisible}/${prefsFormVisible}/${passwordFormVisible}`,
    );
    await shot(page, 'profile-desktop.png');
    await checkOverflow(page, 'Profile');
    await auditA11y(page, 'Profile');

    // ------------------------------------------------------------------
    // 8. Mobile checks (390x844)
    // ------------------------------------------------------------------
    setStep('Mobile 390x844');
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('h1.home-hero-title');
    await page.waitForSelector('.home-loading', { state: 'detached', timeout: 20000 });
    await settle(page, 400);
    const mobileNav = page.getByRole('navigation', { name: 'Mobile primary' });
    const mobileNavVisible = await mobileNav.isVisible();
    const mobileNavInfo = await mobileNav.getByRole('link').evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          name: ((el.innerText || '').trim() || el.getAttribute('aria-label') || ''),
          left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), height: Math.round(r.height),
        };
      }),
    );
    const mobileNavOk = mobileNavVisible && mobileNavInfo.length >= 5 && mobileNavInfo.every((l) => l.name.length > 0 && l.left >= 0 && l.right <= 391 && l.width > 0 && l.height > 0);
    record(
      'Mobile nav visible and accessible at 390px',
      mobileNavOk,
      mobileNavInfo.map((l) => `${l.name}[${l.left}-${l.right}, ${l.height}px]`).join(', '),
    );
    await shot(page, 'home-mobile.png');
    await checkOverflow(page, 'Home mobile');
    await auditA11y(page, 'Home mobile');

    await mobileNav.getByRole('link', { name: 'Tours', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/tours');
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tours-grid a.tour-card');
      return cards.length >= 5 && !document.querySelector('.tour-card-skeleton');
    }, null, { timeout: 20000 });
    await settle(page, 350);
    record('Mobile nav navigates to Tours', new URL(page.url()).pathname === '/tours');
    await shot(page, 'tours-mobile.png');
    await checkOverflow(page, 'Tours mobile');

    if (kyotoDetailPath) {
      await page.goto(`${BASE_URL}${kyotoDetailPath}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => document.querySelectorAll('.itinerary-item').length >= 3, null, { timeout: 15000 });
      await settle(page, 300);
      await checkOverflow(page, 'Tour Detail mobile');
    } else {
      record('No horizontal overflow — Tour Detail mobile @ 390x844', false, 'kyotoDetailPath was not captured earlier');
    }

    await page.goto(`${BASE_URL}/transport`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tp-schedule-card:not(.tp-schedule-card-skeleton)');
      return cards.length >= 3 && document.querySelector('.tp-results')?.getAttribute('aria-busy') !== 'true';
    }, null, { timeout: 20000 });
    await settle(page, 300);
    await checkOverflow(page, 'Transport mobile');

    await page.goto(`${BASE_URL}/companions`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.companions-postcard');
      return cards.length >= 3 && !document.querySelector('.companions-skeleton-card');
    }, null, { timeout: 20000 });
    await settle(page, 300);
    await checkOverflow(page, 'Companions mobile');

    await page.goto(`${BASE_URL}/trips`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const panel = document.querySelector('.trips-panel');
      return panel && panel.getAttribute('aria-busy') !== 'true' && panel.querySelectorAll('.trips-card').length >= 1;
    }, null, { timeout: 20000 });
    await settle(page, 300);
    await checkOverflow(page, 'Trips mobile');

    await page.goto(`${BASE_URL}/profile`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#profile-full-name')?.value === 'Maya Rahman', null, { timeout: 20000 });
    await settle(page, 300);
    await checkOverflow(page, 'Profile mobile');

    await page.setViewportSize({ width: 1440, height: 1000 });
    await settle(page, 200);

    // ------------------------------------------------------------------
    // 9. Logout via UI + Auth mobile overflow
    // ------------------------------------------------------------------
    setStep('Logout via UI');
    await page.locator('.profile-trigger').click();
    await page.waitForSelector('#profile-popover');
    await page.locator('#profile-popover').getByRole('button', { name: 'Sign out', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/login', { timeout: 15000 });
    await page.waitForSelector('#auth-heading');
    record('Logout via UI redirects to /login', new URL(page.url()).pathname === '/login' && (await page.locator('#auth-heading').isVisible()));

    await page.setViewportSize({ width: 390, height: 844 });
    await settle(page, 400);
    await checkOverflow(page, 'Auth mobile');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await settle(page, 350);

    // ------------------------------------------------------------------
    // 10. Operator login + Manage controls
    // ------------------------------------------------------------------
    setStep('Operator login');
    await page.fill('#auth-email', 'operator@example.test');
    await page.fill('#auth-password', DEMO_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL((url) => url.pathname !== '/login', { timeout: 20000 });
    await page.waitForSelector('.profile-trigger');
    await page.waitForFunction(() => /Demo Operator/.test(document.querySelector('.profile-trigger')?.textContent || ''), null, { timeout: 15000 });
    const operatorLanding = new URL(page.url()).pathname;
    const opWelcome = (await page.locator('.toast-region').innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    record('Operator login succeeds via UI', true, `landed on ${operatorLanding}; header "Demo Operator"; toast "${opWelcome.slice(0, 80)}"`);
    if (operatorLanding !== '/') {
      finalNotes.push(`After signing out from /profile and signing back in as operator, the app landed on ${operatorLanding} (preserved next-route state) instead of home; Manage flows were verified from there.`);
    }
    operatorReached = true;

    setStep('Operator Tours manage controls');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Tours', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/tours');
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tours-grid .tour-card');
      return cards.length >= 5 && !document.querySelector('.tour-card-skeleton');
    }, null, { timeout: 20000 });
    const toursManageTab = page.getByRole('tab', { name: /Manage/ });
    const newTourButton = page.getByRole('button', { name: 'New tour', exact: true }).first();
    const toursManageVisible = await toursManageTab.isVisible();
    const newTourVisible = await newTourButton.isVisible();
    record(
      'Operator sees Manage tab and New tour button on Tours',
      toursManageVisible && newTourVisible,
      `Manage tab visible=${toursManageVisible}, New tour visible=${newTourVisible}`,
    );
    await toursManageTab.click();
    await page.waitForFunction(() => document.querySelectorAll('.tour-card-manage').length >= 6, null, { timeout: 15000 });
    const manageCardCount = await page.locator('.tour-card-manage').count();
    const manageActionCount = await page.locator('.tour-card-manage .tour-card-actions button, .tour-card-manage .tour-card-actions a').count();
    record(
      'Operator Tours Manage view renders edit/delete controls for seeded tours',
      manageCardCount >= 6 && manageActionCount >= 12,
      `${manageCardCount} manage cards, ${manageActionCount} actions`,
    );
    await auditA11y(page, 'Tours manage (operator)');

    setStep('Operator Transport manage controls');
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Transport', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/transport');
    await page.waitForFunction(() => {
      const cards = document.querySelectorAll('.tp-schedule-card:not(.tp-schedule-card-skeleton)');
      return cards.length >= 3 && document.querySelector('.tp-results')?.getAttribute('aria-busy') !== 'true';
    }, null, { timeout: 20000 });
    const transportManageTab = page.getByRole('tab', { name: /Manage/ });
    const transportManageVisible = await transportManageTab.isVisible();
    record('Operator sees Manage tab on Transport', transportManageVisible, `Manage tab visible=${transportManageVisible}`);
    await transportManageTab.click();
    await page.waitForFunction(() => {
      return document.querySelector('#tp-manage-schedules') && document.querySelector('#tp-manage-transports') && document.querySelector('#tp-manage-routes');
    }, null, { timeout: 20000 });
    const manageHeadings = await page.locator('#tp-manage-schedules, #tp-manage-transports, #tp-manage-routes').allInnerTexts();
    record(
      'Operator Transport Manage view renders schedules, fleet and routes',
      manageHeadings.length === 3,
      manageHeadings.map((t) => t.trim()).join(' | '),
    );
    await auditA11y(page, 'Transport manage (operator)');

    await context.close();
  } catch (error) {
    fatalError = error;
    record('Maya/operator browser flow completed without aborted step', false, error?.stack || error?.message || String(error));
  }

  // ------------------------------------------------------------------
  // Closing checks
  // ------------------------------------------------------------------
  setStep('Closing checks');
  record('No browser console errors', consoleErrors.length === 0, consoleErrors.length ? JSON.stringify(consoleErrors.slice(0, 5)) : '0 console errors');
  record('No uncaught page errors', pageErrors.length === 0, pageErrors.length ? JSON.stringify(pageErrors.slice(0, 5)) : '0 page errors');
  record('No failed API responses (HTTP >= 400)', apiErrors.length === 0, apiErrors.length ? JSON.stringify(apiErrors.slice(0, 5)) : '0 API error responses');

  const screenshotReport = [];
  let screenshotsOk = true;
  for (const name of expectedScreenshots) {
    const file = path.join(SHOTS_DIR, name);
    if (!fs.existsSync(file)) {
      screenshotsOk = false;
      screenshotReport.push(`${name}: MISSING`);
    } else {
      const size = fs.statSync(file).size;
      if (size < 2000) screenshotsOk = false;
      screenshotReport.push(`${name}: ${size}b`);
    }
  }
  record('All 10 required screenshots saved', screenshotsOk, screenshotReport.join(', '));

  const nonFatalNetworkFailures = failedRequests.filter((f) => !/\/api\//.test(f.url));
  if (failedRequests.length) {
    finalNotes.push(`Failed network requests observed (non-API): ${JSON.stringify(failedRequests.slice(0, 8))}`);
  }
  if (nonFatalNetworkFailures.length) {
    finalNotes.push(`${nonFatalNetworkFailures.length} request(s) failed outside /api (images or dev-server HMR); the app renders fallbacks and no console errors were raised.`);
  }
  finalNotes.push(`Browser: ${CHROME}, headless via playwright-core, baseURL ${BASE_URL}.`);
  finalNotes.push('Inbox data was seeded through the API (Maya proposed to Arif\'s Bali trip); UI inbox modal for Arif was not opened in this run.');
  finalNotes.push('Desktop viewport 1440x1000; mobile viewport 390x844. Screenshots are viewport captures.');

  const failedChecks = checks.filter((c) => !c.ok);
  const issues = [
    ...failedChecks.map((c) => `${c.name}: ${c.detail}`),
  ];
  if (fatalError) issues.push(`Fatal flow error: ${fatalError.message || String(fatalError)}`);

  passed = checks.length > 0 && failedChecks.length === 0 && consoleErrors.length === 0 && pageErrors.length === 0 && !fatalError;

  console.log('\n=== QA_RESULT_JSON ===');
  console.log(JSON.stringify({
    passed,
    checks,
    screenshots: expectedScreenshots.map((n) => `frontend/screenshots/${n}`),
    issues,
    notes: finalNotes,
    consoleErrors,
    pageErrors,
    apiErrors,
    failedRequests,
  }));
} finally {
  await browser.close().catch(() => {});
}
process.exitCode = passed ? 0 : 1;
