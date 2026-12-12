// Vuurklas live-server. Doet hetzelfde als het stukje Firebase dat vuurklas gebruikt:
//   GET/PUT/POST/DELETE  /kamers/{CODE}/{pad}.json   (POST = toevoegen met nieuwe id)
//   GET ...?orderBy="v"&equalTo=X                     (alleen antwoorden van één vraag)
//   WebSocket op hetzelfde adres = live meeluisteren ({path,data} zoals Firebase 'put')
// Elke kamer is een eigen Durable Object in de EU. Een kamer wist zichzelf 4 uur na de laatste wijziging.
// Er gaan alleen anonieme antwoorden en schuilnamen doorheen. Geen namen, geen IP-adressen opgeslagen.
import { DurableObject } from 'cloudflare:workers';

const KOP = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const BEWAAR = 4 * 3600 * 1000;      // kamer weg na 4 uur stilte
const MAX_BODY = 8 * 1024;           // per bericht
const MAX_KAMER = 1500 * 1024;       // hele kamer
const SEG = /^[A-Za-z0-9_-]{1,40}$/;

const json = (data, status = 200) => new Response(JSON.stringify(data === undefined ? null : data), { status, headers: { ...KOP, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const fout = (status, tekst) => json({ error: tekst }, status);

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: KOP });
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/kamers\/([A-Z0-9]{3,8})((?:\/[^/]+)*)\.json$/);
    if (!m) {
      if (url.pathname === '/' || url.pathname === '') {
        // ook bruikbaar voor test.html: ophalen + WebSocket-echo
        if (req.headers.get('Upgrade') === 'websocket') {
          const [client, server] = Object.values(new WebSocketPair());
          server.accept();
          server.addEventListener('message', e => server.send('echo:' + e.data));
          return new Response(null, { status: 101, webSocket: client });
        }
        return json({ ok: true, vuurklas: 'live' });
      }
      return fout(404, 'Onbekend adres');
    }
    const pad = m[2].split('/').filter(Boolean);
    if (!pad.every(s => SEG.test(s))) return fout(400, 'Ongeldig pad');
    let ns = env.KAMER;
    try { ns = env.KAMER.jurisdiction('eu'); ns.idFromName('x'); } catch (e) { ns = env.KAMER; } // lokaal testen kent geen EU-jurisdictie
    return ns.get(ns.idFromName(m[1])).fetch(req);
  }
};

// Firebase-achtige push-id: op tijd gesorteerd
const TEKENS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';
let vorigeT = 0, vorigeR = [];
function pushId() {
  let t = Date.now(); const dubbel = t === vorigeT; vorigeT = t;
  let s = ''; for (let i = 0; i < 8; i++) { s = TEKENS[t % 64] + s; t = Math.floor(t / 64); }
  if (!dubbel) vorigeR = Array.from({ length: 12 }, () => Math.floor(Math.random() * 64));
  else { let i = 11; while (i >= 0 && vorigeR[i] === 63) vorigeR[i--] = 0; if (i >= 0) vorigeR[i]++; }
  return s + vorigeR.map(n => TEKENS[n]).join('');
}

function pak(boom, pad) { let o = boom; for (const s of pad) { if (o == null || typeof o !== 'object') return null; o = o[s]; } return o === undefined ? null : o; }
function zet(boom, pad, waarde) {
  if (!pad.length) return waarde == null ? {} : waarde;
  const keten = [boom]; let o = boom;
  for (let i = 0; i < pad.length - 1; i++) { if (o[pad[i]] == null || typeof o[pad[i]] !== 'object') o[pad[i]] = {}; o = o[pad[i]]; keten.push(o); }
  if (waarde == null) delete o[pad[pad.length - 1]]; else o[pad[pad.length - 1]] = waarde;
  for (let i = keten.length - 1; i > 0; i--) if (Object.keys(keten[i]).length === 0) delete keten[i - 1][pad[i - 1]];
  return boom;
}
// null-waarden weghalen zoals Firebase
function schoon(w) { if (w == null || typeof w !== 'object') return w; const o = Array.isArray(w) ? [] : {}; for (const k in w) { const v = schoon(w[k]); if (v != null) o[k] = v; } return Array.isArray(o) ? o : (Object.keys(o).length ? o : null); }

// Regels (zelfde als in Firebase): status vrij, antwoorden alleen toevoegen, spelers vrij, hele kamer alleen wissen.
function mag(methode, pad, boom) {
  const [a, b, c] = pad;
  if (!a) return methode === 'DELETE' || methode === 'GET';
  if (methode === 'GET') return true;
  if (a === 'status') return true;
  if (a === 'spelers') return !!b && !c || methode === 'DELETE' && !b;
  if (a === 'antwoorden') {
    if (methode === 'POST') return !b;
    if (methode === 'PUT') return !!b && !c && pak(boom, ['antwoorden', b]) == null;
    return false;
  }
  return false;
}

export class Kamer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.boom = {};
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // houdt telefoons verbonden zonder kosten
    ctx.blockConcurrencyWhile(async () => { this.boom = (await ctx.storage.get('t')) || {}; });
  }

  async fetch(req) {
    const url = new URL(req.url);
    const pad = url.pathname.replace(/^\/kamers\/[A-Z0-9]+/, '').replace(/\.json$/, '').split('/').filter(Boolean);
    if (req.headers.get('Upgrade') === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ pad });
      server.send(JSON.stringify({ path: '/', data: pak(this.boom, pad) }));
      return new Response(null, { status: 101, webSocket: client });
    }
    const methode = req.method === 'PATCH' ? 'PUT' : req.method;
    if (!['GET', 'PUT', 'POST', 'DELETE'].includes(methode)) return fout(405, 'Niet toegestaan');
    if (!mag(methode, pad, this.boom)) return fout(401, 'Permission denied');
    if (methode === 'GET') {
      let w = pak(this.boom, pad);
      const ob = url.searchParams.get('orderBy'), eq = url.searchParams.get('equalTo');
      if (ob && eq != null && w && typeof w === 'object') {
        let veld, doel; try { veld = JSON.parse(ob); doel = JSON.parse(eq); } catch (e) { return fout(400, 'orderBy/equalTo ongeldig'); }
        const uit = {}; for (const k in w) if (w[k] && w[k][veld] === doel) uit[k] = w[k]; w = uit;
      }
      return json(w && typeof w === 'object' && !Object.keys(w).length ? null : w);
    }
    let waarde = null;
    if (methode !== 'DELETE') {
      const tekst = await req.text();
      if (tekst.length > MAX_BODY) return fout(413, 'Te groot');
      try { waarde = schoon(JSON.parse(tekst)); } catch (e) { return fout(400, 'Geen geldige JSON'); }
    }
    if (methode === 'POST') { const id = pushId(); await this.schrijf([...pad, id], waarde); return json({ name: id }); }
    const r = await this.schrijf(pad, waarde);
    if (r) return r;
    return json(waarde);
  }

  async schrijf(pad, waarde) {
    if (!pad.length) {
      // hele kamer wissen
      this.boom = {};
      await this.ctx.storage.deleteAll();
      this.zend(pad, null);
      return null;
    }
    const oud = JSON.stringify(this.boom);
    zet(this.boom, pad, waarde);
    if (JSON.stringify(this.boom).length > MAX_KAMER) { this.boom = JSON.parse(oud); return fout(507, 'Kamer vol'); }
    await this.ctx.storage.put({ t: this.boom, l: Date.now() });
    if ((await this.ctx.storage.getAlarm()) == null) await this.ctx.storage.setAlarm(Date.now() + BEWAAR);
    this.zend(pad, waarde);
    return null;
  }

  // Wijziging doorgeven aan iedereen die op dat stuk (of erboven/eronder) luistert
  zend(pad, waarde) {
    for (const ws of this.ctx.getWebSockets()) {
      let lp; try { lp = ws.deserializeAttachment().pad; } catch (e) { continue; }
      let bericht = null;
      if (pad.length >= lp.length && lp.every((s, i) => pad[i] === s)) bericht = { path: '/' + pad.slice(lp.length).join('/'), data: waarde };
      else if (lp.length > pad.length && pad.every((s, i) => lp[i] === s)) bericht = { path: '/', data: pak(this.boom, lp) };
      if (bericht) try { ws.send(JSON.stringify(bericht)); } catch (e) {}
    }
  }

  // Berichten via de WebSocket: {op:'put', path:'/spelers/id', data:{...}} (goedkoper dan losse verzoeken)
  async webSocketMessage(ws, msg) {
    let o; try { o = JSON.parse(msg); } catch (e) { return; }
    if (!o || o.op !== 'put' || typeof o.path !== 'string' || msg.length > MAX_BODY) return;
    const pad = o.path.split('/').filter(Boolean);
    if (!pad.every(s => SEG.test(s)) || !pad.length || !mag('PUT', pad, this.boom)) return;
    await this.schrijf(pad, schoon(o.data));
  }
  webSocketClose(ws, code) { try { ws.close(code, 'dicht'); } catch (e) {} }
  webSocketError() {}

  async alarm() {
    const l = (await this.ctx.storage.get('l')) || 0;
    if (Date.now() - l >= BEWAAR - 60000) {
      for (const ws of this.ctx.getWebSockets()) try { ws.close(1000, 'kamer gewist'); } catch (e) {}
      this.boom = {};
      await this.ctx.storage.deleteAll();
    } else await this.ctx.storage.setAlarm(l + BEWAAR);
  }
}
