/* ---------- shared data (Claude artifact db) ----------
   The trackers on SharePoint are the source: every load rebuilds the state from them (seed).
   What people change in the app (checks completed, actions updated, people, settings...) is
   saved as one small document per item in the artifact's shared database, then laid over the
   tracker data for everyone who opens the app. One document per item means no list limits
   (no 5,000-item view threshold) and no two people overwriting each other's whole data.
   If the database is not available (file opened offline), the app keeps working in this
   browser only. */
const SYNC = { db:null, live:false, base:{}, chain:Promise.resolve(), unsub:null };
const MAPS = ["records", "actions", "users", "homes", "signoff"];
const REG_MAPS = ["fire", "residents"];
const REG_LISTS = ["trackers", "capacity", "maintenance", "onboarding", "staff"];
const SINGLES = ["settings", "matrix", "caps"];
const regKey = x => [x.homeId, x.ref || x.module || x.id].join("|");
const docId = (coll, key) => (coll + "~" + key).replace(/[^A-Za-z0-9._-]/g, c => "_" + c.charCodeAt(0).toString(16)).slice(0, 400);

/* Every editable item in the state, as { "coll\u0001key": json }. */
function syncUnits(st){
  const u = {}; const put = (c, k, v) => { u[c + "\u0001" + k] = JSON.stringify(v); };
  MAPS.forEach(c => Object.entries(st[c] || {}).forEach(([k, v]) => put(c, k, v)));
  REG_MAPS.forEach(r => Object.entries((st.registers || {})[r] || {}).forEach(([k, v]) => put("reg." + r, k, v)));
  REG_LISTS.forEach(r => ((st.registers || {})[r] || []).forEach(x => put("reg." + r, regKey(x), x)));
  SINGLES.forEach(c => put(c, "-", st[c]));
  (st.activity || []).forEach(a => put("activity", a.at + "|" + a.by, a));
  return u;
}

function applyUnit(coll, key, v, del){
  if (MAPS.includes(coll)){ if (del) delete S[coll][key]; else S[coll][key] = v; return; }
  if (SINGLES.includes(coll)){ if (!del) S[coll] = v; return; }
  if (coll === "activity"){ if (del || S.activity.some(a => a.at + "|" + a.by === key)) return; S.activity.push(v); S.activity.sort((a, b) => a.at < b.at ? 1 : -1); return; }
  if (coll.startsWith("reg.")){
    const r = coll.slice(4);
    if (REG_MAPS.includes(r)){ if (del) delete S.registers[r][key]; else S.registers[r][key] = v; return; }
    const list = S.registers[r] || (S.registers[r] = []); const i = list.findIndex(x => regKey(x) === key);
    if (del){ if (i >= 0) list.splice(i, 1); } else if (i >= 0) list[i] = v; else list.push(v);
  }
}

function applyDoc(d){
  if (!d || !d.coll) return false;
  let v = null; try { v = d.del ? null : JSON.parse(d.v); } catch(e){ return false; }
  applyUnit(d.coll, d.key, v, !!d.del);
  SYNC.base[d.coll + "\u0001" + d.key] = d.del ? undefined : d.v;
  return true;
}

async function startSync(){
  if (!window.claude || !window.claude.use) return;
  let db = null; try { db = await window.claude.use("db"); } catch(e){ db = null; }
  if (!db) return;
  const keep = S.session;
  const timer = setTimeout(() => { if (!SYNC.live) toast("Shared data is taking a while. Changes stay on this device for now."); }, 10000);
  try {
    const snap = await db.collection("edits").get();
    clearTimeout(timer);
    S = seed(realToday()); S.session = keep;
    SYNC.db = db; SYNC.base = syncUnits(S);
    snap.docs.forEach(s => applyDoc(s.data()));
    SYNC.live = true; save(); EV = null; render();
    SYNC.unsub = db.collection("edits").onSnapshot(q => {
      if (q.metadata && q.metadata.hasPendingWrites) return;
      let changed = false;
      q.docs.forEach(s => { const d = s.data(); if (d && SYNC.base[d.coll + "\u0001" + d.key] !== (d.del ? undefined : d.v)) changed = applyDoc(d) || changed; });
      if (changed){ lsSet(STORE_KEY, JSON.stringify(Object.assign({}, S, { ui: undefined }))); EV = null; if (!document.querySelector(".modal")) render(); }
    }, () => {});
  } catch(e){ clearTimeout(timer); console.warn("shared data unavailable", e); }
}

/* Called from save(): write only the items that changed, one document each, one write at a time. */
function pushChanges(){
  if (!SYNC.live) return;
  const now = syncUnits(S), who = (me() || {}).id || "";
  const keys = new Set([...Object.keys(now), ...Object.keys(SYNC.base)]);
  for (const k of keys){
    if (now[k] === SYNC.base[k]) continue;
    const [coll, key] = k.split("\u0001");
    if (coll === "activity" && now[k] === undefined) { SYNC.base[k] = undefined; continue; }
    const doc = now[k] === undefined ? { coll, key, del:true, by:who, at:new Date().toISOString() } : { coll, key, v:now[k], by:who, at:new Date().toISOString() };
    SYNC.base[k] = now[k];
    SYNC.chain = SYNC.chain.then(() => SYNC.db.doc("edits/" + docId(coll, key)).set(doc)).catch(e => { console.warn("save failed", e); toast("Could not save to shared data. Check your connection."); });
  }
}
