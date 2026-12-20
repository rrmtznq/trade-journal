// Refreshes calendar-data.js from the Forex Factory weekly feed (times are kept as given, US Eastern offsets included).
import fs from 'node:fs';
const FILE = 'calendar-data.js';
const FEED = 'https://nfs.faireconomy.media/ff_calendar_thisweek.json';
let fresh;
try {
  const r = await fetch(FEED, { headers: { 'User-Agent': 'Mozilla/5.0 (trade-journal calendar refresh)' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fresh = await r.json();
  if (!Array.isArray(fresh) || !fresh.length) throw new Error('empty feed');
} catch (e) {
  console.log('Feed unavailable, keeping the existing file:', e.message);
  process.exit(0);
}
let old = [];
try {
  const txt = fs.readFileSync(FILE, 'utf8');
  old = JSON.parse(txt.slice(txt.indexOf('window.CAL_DATA=') + 16).replace(/;\s*$/, '')).events || [];
} catch (e) {}
const key = e => [e.title, e.country, e.date].join('|');
const map = new Map();
const cutoff = Date.now() - 14 * 864e5;
old.forEach(e => { if (new Date(e.date).getTime() >= cutoff) map.set(key(e), e); });
fresh.forEach(e => map.set(key(e), {
  title: e.title, country: e.country, date: e.date, impact: e.impact,
  forecast: e.forecast || '', previous: e.previous || '', ...(e.actual ? { actual: e.actual } : {}),
}));
const events = [...map.values()].sort((a, b) => new Date(a.date) - new Date(b.date));
const out = '// Forex Factory calendar (all impacts). Times are US Eastern. Refreshed automatically.\n' +
  'window.CAL_DATA=' + JSON.stringify({ updated: new Date().toISOString().slice(0, 10), source: 'Forex Factory', events }) + ';\n';
fs.writeFileSync(FILE, out);
console.log('Wrote', events.length, 'events');
