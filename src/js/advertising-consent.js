// Whop's documented queue and account scope; loading is opt-in only.
// https://docs.whop.com/developer/ads/pixel
export const WHOP_ACCOUNT = 'biz_trLnO9GN6EVQhw';
export const WHOP_ORIGIN = 'https://t.whop.tw';
export const CONSENT_KEY = 'jomovate-advertising-consent-v1';
export const CONSENT_TTL = 180 * 24 * 60 * 60 * 1000;

export function readConsent(win, now = Date.now()) {
  try {
    const value = JSON.parse(win.localStorage.getItem(CONSENT_KEY));
    if (value && ['accept', 'reject'].includes(value.choice) &&
        Number.isFinite(value.time) && value.time <= now &&
        now - value.time < CONSENT_TTL) return value.choice;
  } catch { /* Storage disabled or invalid: default to no tracking. */ }
  return null;
}

export function saveConsent(win, choice) {
  try {
    win.localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, time: Date.now() }));
    return readConsent(win) === choice;
  } catch { return false; }
}

export function startWhop(win, doc) {
  if (win.whop) return;
  const whop = win.whop = {
    q: [], t: Date.now(), s: [], o: WHOP_ORIGIN,
    track(...args) { whop.q.push([Date.now(), ...args]); },
    setScope(...args) {
      whop.s = args.filter((x) => typeof x === 'string');
      whop.q.push([Date.now(), 'setScope', ...whop.s]);
    },
    scope(...scope) {
      return { track(...args) { whop.q.push([Date.now(), ...args, { __scope: scope }]); } };
    },
  };
  whop.setScope(WHOP_ACCOUNT);
  whop.track('page');
  const script = doc.createElement('script');
  script.async = true;
  script.src = WHOP_ORIGIN + '/s.js';
  doc.head.appendChild(script);
}

export function initAdvertisingConsent(win, doc) {
  const panel = doc.getElementById('advertising-consent');
  const preferences = doc.querySelector('[data-advertising-preferences]');
  if (!panel || !preferences) return;
  const eligible = panel.dataset.whopPage === 'yes';
  const status = panel.querySelector('[data-advertising-status]');
  let active = false;
  let openedFromPreferences = false;
  const show = (focus = false) => {
    const current = readConsent(win);
    // The initial message already explains that tracking requires consent.
    status.hidden = current === null;
    status.textContent = current === 'accept' ? 'Advertising is accepted. Rejecting stops future tracking.' :
      current === 'reject' ? 'Advertising is rejected.' : '';
    panel.hidden = false;
    if (focus) {
      openedFromPreferences = true;
      panel.querySelector('h2').focus({ preventScroll: true });
    }
  };
  const activate = () => {
    if (eligible && !active && readConsent(win) === 'accept') {
      active = true;
      startWhop(win, doc);
    }
  };
  preferences.hidden = false;
  preferences.addEventListener('click', () => show(true));
  for (const button of panel.querySelectorAll('[data-advertising-choice]')) {
    button.addEventListener('click', () => {
      const choice = button.dataset.advertisingChoice;
      if (!saveConsent(win, choice)) {
        // If a rejection cannot be written, try removing any previous consent.
        if (choice === 'reject') {
          try { win.localStorage.removeItem(CONSENT_KEY); } catch { /* blocked */ }
          if (active && readConsent(win) !== 'accept') { win.location.reload(); return; }
        }
        status.hidden = false;
        status.textContent = 'Your browser could not save this preference. Advertising requires a saved acceptance. If you previously accepted and cannot withdraw here, clear site data in your browser and reload.';
        return;
      }
      panel.hidden = true;
      if (choice === 'reject' && active) {
        // A reload disposes of the third-party script and its event handlers.
        win.location.reload();
        return;
      }
      if (choice === 'accept') activate();
      if (openedFromPreferences) preferences.focus({ preventScroll: true });
      else doc.getElementById('main')?.focus({ preventScroll: true });
      openedFromPreferences = false;
    });
  }
  const refresh = () => {
    const choice = readConsent(win);
    if (active && choice !== 'accept') { win.location.reload(); return; }
    if (choice === 'accept') { panel.hidden = true; activate(); }
    else if (choice === 'reject') panel.hidden = true;
    else if (eligible) show();
  };
  win.addEventListener('storage', (event) => {
    if (event.key === CONSENT_KEY || event.key === null) refresh();
  });
  win.addEventListener('pageshow', (event) => { if (event.persisted) refresh(); });
  refresh();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  initAdvertisingConsent(window, document);
}
