import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initAdvertisingConsent, readConsent, CONSENT_KEY, CONSENT_TTL, WHOP_ACCOUNT } from '../src/js/advertising-consent.js';

function setup({ choice, age = 0, eligible = true, blocked = false } = {}) {
  const values = new Map();
  if (choice) values.set(CONSENT_KEY, JSON.stringify({ choice, time: Date.now() - age }));
  const el = (dataset = {}) => ({
    hidden: true, dataset, textContent: '', listeners: {},
    addEventListener(name, handler) { this.listeners[name] = handler; },
    click() { this.listeners.click(); }, focused: false, focus() { this.focused = true; }, scrollIntoView() {},
  });
  const status = el(), heading = el(), preferences = el(), main = el();
  const accept = el({ advertisingChoice: 'accept' }), reject = el({ advertisingChoice: 'reject' });
  const panel = Object.assign(el({ whopPage: eligible ? 'yes' : 'no' }), {
    querySelector(s) { return s === 'h2' ? heading : status; },
    querySelectorAll() { return [reject, accept]; },
  });
  const scripts = [];
  const doc = {
    getElementById(id) { return id === 'main' ? main : panel; }, querySelector() { return preferences; },
    createElement() { return {}; },
    head: { appendChild(script) { scripts.push(script); } },
  };
  const win = {
    localStorage: {
      getItem(key) { if (blocked) throw Error('storage blocked'); return values.get(key) ?? null; },
      setItem(key, val) { if (blocked) throw Error('storage blocked'); values.set(key, val); },
      removeItem(key) { if (blocked) throw Error('storage blocked'); values.delete(key); },
    },
    listeners: {}, reloads: 0,
    addEventListener(name, handler) { this.listeners[name] = handler; },
    location: { reload() { win.reloads++; } },
  };
  initAdvertisingConsent(win, doc);
  return { values, doc, win, panel, preferences, accept, reject, scripts, status, heading, main };
}

test('new visitor: no Whop script or queued events until affirmative acceptance', () => {
  const s = setup();
  assert.equal(s.panel.hidden, false);
  assert.equal(s.win.whop, undefined);
  assert.equal(s.scripts.length, 0);
  s.accept.click();
  assert.equal(s.panel.hidden, true);
  assert.equal(readConsent(s.win), 'accept');
  assert.equal(s.scripts.length, 1);
  assert.equal(s.scripts[0].src, 'https://t.whop.tw/s.js');
  assert.deepEqual(s.win.whop.q.map((e) => e.slice(1)), [
    ['setScope', WHOP_ACCOUNT], ['page'],
  ]);
  s.preferences.click();
  s.accept.click();
  assert.equal(s.scripts.length, 1);
  assert.equal(s.win.whop.q.length, 2);
});

test('rejection is remembered without loading Whop', () => {
  const s = setup();
  s.reject.click();
  assert.equal(readConsent(s.win), 'reject');
  assert.equal(s.scripts.length, 0);
  assert.equal(s.win.whop, undefined);
  assert.equal(s.panel.hidden, true);
  const next = setup({ choice: 'reject' });
  assert.equal(next.scripts.length, 0);
  assert.equal(next.panel.hidden, true);
});

test('saved, unexpired acceptance loads the correct account once', () => {
  const s = setup({ choice: 'accept' });
  assert.equal(s.scripts.length, 1);
  assert.equal(s.win.whop.s[0], WHOP_ACCOUNT);
  assert.equal(s.panel.hidden, true);
});

test('expired or invalid preference fails closed', () => {
  for (const choice of ['accept', 'invalid']) {
    const s = setup({ choice, age: CONSENT_TTL + 1000 });
    assert.equal(s.scripts.length, 0);
    assert.equal(s.panel.hidden, false);
  }
});

test('no advertising script outside approved funnel, even with acceptance', () => {
  const s = setup({ eligible: false, choice: 'accept' });
  assert.equal(s.scripts.length, 0);
  assert.equal(s.panel.hidden, true);
  assert.equal(s.preferences.hidden, false);
});

test('withdrawing consent saves rejection and reloads the tracked page', () => {
  const s = setup({ choice: 'accept' });
  s.preferences.click();
  assert.equal(s.panel.hidden, false);
  s.reject.click();
  assert.equal(readConsent(s.win), 'reject');
  assert.equal(s.win.reloads, 1);
  assert.equal(setup({ choice: 'reject' }).scripts.length, 0);
});

test('withdrawal in another tab triggers reload on the active page', () => {
  const s = setup({ choice: 'accept' });
  s.values.set(CONSENT_KEY, JSON.stringify({ choice: 'reject', time: Date.now() }));
  s.win.listeners.storage({ key: CONSENT_KEY });
  assert.equal(s.win.reloads, 1);
});

test('blocked local storage does not activate Whop', () => {
  const s = setup({ blocked: true });
  s.accept.click();
  assert.equal(s.scripts.length, 0);
  assert.equal(s.win.whop, undefined);
});

test('initial banner is concise; choices and reopened preference focus behave correctly', () => {
  const s = setup();
  assert.equal(s.status.hidden, true);
  s.reject.click();
  assert.equal(s.main.focused, true);
  assert.equal(s.preferences.focused, false);
  s.preferences.click();
  assert.equal(s.status.hidden, false);
  assert.equal(s.status.textContent, 'Advertising is rejected.');
  assert.equal(s.heading.focused, true);
  s.reject.click();
  assert.equal(s.preferences.focused, true);
});
