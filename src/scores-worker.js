// Fight Scramble leaderboard: a small Cloudflare Worker of its own, separate from the one that serves the games.
// Route: fightscramble.com/api/scores*   Needs a D1 database bound as DB. The tables are made on first use.
//   GET  /api/scores?game=getaway-city                      -> {day:{top}, all:{top}}
//   POST /api/scores {do:'start', game}                     -> {run}   a ticket, taken when a game starts
//   POST /api/scores {do:'save', game, run, id, name, score} -> {name, tag, day:{top,me}, all:{top,me}}
// The browser's ID works like a password, so only a hash of it is stored and it is never sent back. No names, emails or
// internet addresses are stored. Scores come from the browser and can be faked; the ticket stops anyone claiming a longer
// time than has really passed since their game started.
const SITE = 'https://fightscramble.com';
const GAMES = { 'getaway-city': { min: 300, max: 144000, perSec: 10 } };   // tenths of a second survived: 30 s to 4 h
const TOP = 10;
const BAD = ['ASS', 'AZZ', 'CNT', 'COC', 'COK', 'CUM', 'DIC', 'DIK', 'FAG', 'FCK', 'FGT', 'FKU', 'FUC', 'FUK', 'FUQ', 'FUX', 'HOE', 'JIZ', 'KKK', 'KYS', 'NGR', 'NIG', 'NGA', 'PIS', 'SEX', 'SHT', 'SUK', 'TIT', 'VAG', 'WTF', 'XXX'];

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: {
  'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const no = (error, status = 400) => json({ error }, status);
const today = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
async function hash(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fightscramble-scores:' + s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    'CREATE TABLE IF NOT EXISTS players (who TEXT PRIMARY KEY, name TEXT NOT NULL, ts INTEGER NOT NULL)',
    // day is a date like 2026-12-31, or "all" for the all-time board: one best score per player per board
    'CREATE TABLE IF NOT EXISTS best (game TEXT NOT NULL, day TEXT NOT NULL, who TEXT NOT NULL, score INTEGER NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (game, day, who))',
    'CREATE INDEX IF NOT EXISTS best_rank ON best (game, day, score DESC, ts)',
    'CREATE TABLE IF NOT EXISTS runs (run TEXT PRIMARY KEY, game TEXT NOT NULL, start INTEGER NOT NULL, who TEXT, score INTEGER)',
  ].map(q => db.prepare(q)));
  ready = true;
}

// at most 60 requests a minute from one connection; counted in memory only, never stored
let hits = new Map(), minute = 0;
function tooMany(ip) {
  const m = Math.floor(Date.now() / 60000); if (m !== minute) { minute = m; hits = new Map(); }
  const n = (hits.get(ip) || 0) + 1; hits.set(ip, n); return n > 60;
}

async function board(db, game, day, who) {
  const rows = (await db.prepare('SELECT b.who, p.name, b.score FROM best b JOIN players p ON p.who = b.who WHERE b.game = ? AND b.day = ? ORDER BY b.score DESC, b.ts LIMIT ?').bind(game, day, TOP).all()).results;
  const out = { top: rows.map(r => ({ n: r.name, s: r.score, t: r.who.slice(0, 10) })) };
  const me = who && await db.prepare('SELECT score, ts FROM best WHERE game = ? AND day = ? AND who = ?').bind(game, day, who).first();
  if (me) {
    const above = 'FROM best b JOIN players p ON p.who = b.who WHERE b.game = ? AND b.day = ? AND (b.score > ? OR (b.score = ? AND b.ts < ?))';
    const n = await db.prepare('SELECT COUNT(*) AS n ' + above).bind(game, day, me.score, me.score, me.ts).first();
    const next = await db.prepare('SELECT p.name, b.score ' + above + ' ORDER BY b.score, b.ts DESC LIMIT 1').bind(game, day, me.score, me.score, me.ts).first();
    out.me = { rank: n.n + 1, s: me.score, next: next ? { n: next.name, s: next.score } : null };
  }
  return out;
}
const boards = async (db, game, who) => ({ day: await board(db, game, today(Date.now()), who), all: await board(db, game, 'all', who) });

async function save(db, b, g) {
  const now = Date.now(), score = b.score, name = String(b.name || '').toUpperCase();
  if (!/^[A-Z]{3}$/.test(name)) return no('Type 3 letters, A to Z.');
  if (BAD.includes(name)) return no('Please pick 3 different letters.');
  if (!/^[A-Z0-9]{12}$/.test(b.id || '')) return no('This browser has no player ID.');
  if (!Number.isInteger(score) || score < g.min || score > g.max) return no('That score is not allowed.');
  const run = await db.prepare('SELECT start FROM runs WHERE run = ? AND game = ?').bind(String(b.run || ''), b.game).first();
  if (!run || score / g.perSec > (now - run.start) / 1000 + 5) return no('That game could not be checked, so it was not saved.');
  const who = await hash(b.id);
  // one ticket = one score. Sending the same score again is fine: the first answer may have got lost on the way.
  await db.prepare('UPDATE runs SET who = ?, score = ? WHERE run = ? AND who IS NULL').bind(who, score, b.run).run();
  const used = await db.prepare('SELECT who, score FROM runs WHERE run = ?').bind(b.run).first();
  if (!used || used.who !== who || used.score !== score) return no('That game was already saved.');
  const put = day => db.prepare('INSERT INTO best (game, day, who, score, ts) VALUES (?, ?, ?, ?, ?) ON CONFLICT (game, day, who) DO UPDATE SET score = excluded.score, ts = excluded.ts WHERE excluded.score > best.score').bind(b.game, day, who, score, now);
  await db.batch([
    db.prepare('INSERT INTO players (who, name, ts) VALUES (?, ?, ?) ON CONFLICT (who) DO UPDATE SET name = excluded.name').bind(who, name, now),
    put('all'), put(today(now))]);
  return json({ name, tag: who.slice(0, 10), ...await boards(db, b.game, who) });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url), post = request.method === 'POST', db = env.DB;
      if (url.pathname !== '/api/scores') return no('Not found.', 404);
      if (!post && request.method !== 'GET') return no('Not allowed.', 405);
      if (!db) return no('The leaderboard is not set up yet.', 503);
      if (tooMany(request.headers.get('cf-connecting-ip') || '')) return no('Too many tries. Wait a minute.', 429);
      let b = { game: url.searchParams.get('game') };
      if (post) {
        if (request.headers.get('origin') !== (env.SITE || SITE)) return no('Not allowed.', 403);
        const text = await request.text(); if (text.length > 500) return no('Too big.', 413);
        try { b = JSON.parse(text); } catch (e) { b = null; }
        if (!b || typeof b !== 'object') return no('Bad request.');
      }
      const g = Object.hasOwn(GAMES, b.game) && GAMES[b.game]; if (!g) return no('Unknown game.');
      await setup(db);
      if (!post) return json(await boards(db, b.game));
      if (b.do === 'save') return await save(db, b, g);
      if (b.do !== 'start') return no('Bad request.');
      const run = crypto.randomUUID(), now = Date.now();
      await db.prepare('INSERT INTO runs (run, game, start) VALUES (?, ?, ?)').bind(run, b.game, now).run();
      if (Math.random() < .02) await db.batch([                         // now and then, clear out old tickets and old daily boards
        db.prepare('DELETE FROM runs WHERE start < ?').bind(now - 2 * 864e5),
        db.prepare("DELETE FROM best WHERE day <> 'all' AND day < ?").bind(today(now - 30 * 864e5))]);
      return json({ run });
    } catch (e) { console.error(e); return no('The leaderboard is having trouble. Try again.', 500); }
  }
};
