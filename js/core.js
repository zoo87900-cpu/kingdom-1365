// 공통: 설정, 상태, 저장소(Firebase / 로컬 미리보기), 화면 전환, 모달, 유틸
export const CFG = Object.assign({ kingdom: "1365", firebase: null, adminEmail: "" }, window.KD_CONFIG || {});
export const KD = String(CFG.kingdom);

export const S = { members: {}, farms: {}, flags: {}, reports: {}, attendResp: {}, osirisVotes: {}, prepResp: {}, meta: {}, ready: false };
export const UI = { tab: "active", q: "", role: "", sort: "gain", dir: -1, flag: null, node: "D1", side: "our",
  combatQ: "", combatUnit: "", combatRole: "", farmQ: "", farmMain: "", farmStay: "", farmPass: "", farmMatch: "",
  cSort: "merit", cDir: -1, cKind: "" };
export const A = { admin: false, uid: null, store: null };
export const VIEWS = {};

// ---------- utils ----------
export const $ = (s, el = document) => el.querySelector(s);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const isNum = v => v !== null && v !== undefined && v !== "" && !isNaN(v);
export const nf = n => isNum(n) ? Number(n).toLocaleString("ko-KR") : "—";
export const sn = n => {
  if (!isNum(n)) return "—";
  const a = Math.abs(n), s = n < 0 ? "-" : "";
  if (a >= 1e12) return s + (a / 1e12).toFixed(2) + "T";
  if (a >= 1e9) return s + (a / 1e9).toFixed(2) + "B";
  if (a >= 1e6) return s + (a / 1e6).toFixed(2) + "M";
  if (a >= 1e3) return s + (a / 1e3).toFixed(1) + "K";
  return s + a;
};
export const signed = n => isNum(n) ? (n > 0 ? "+" : "") + nf(n) : "—";
export const toInt = v => { if (v === null || v === undefined) return null; const u = String(v).trim().match(/^(-?[\d.,]+)\s*([kmbt])$/i); if (u) { const x = parseFloat(u[1].replace(/,/g, "")); return isNaN(x) ? null : Math.round(x * { k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[u[2].toLowerCase()]); } const s = String(v).replace(/[^\d.\-]/g, ""); if (!s || s === "-" || s === ".") return null; const n = Number(s); return isNaN(n) ? null : Math.round(n); };
export const now = () => new Date().toISOString();
export const uidGen = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const TAGCH = /[ᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁᵂᵃᵇᵈᵉᵍʰᶦʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ™ᵀᴹ丶〇㋛シ]/g;
export const normName = s => String(s || "").replace(TAGCH, "").replace(/[\s\[\]().·_\-]/g, "").toLowerCase();
export const hue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.codePointAt(0)) % 360; return h; };
export const initial = s => (Array.from(String(s || "").replace(TAGCH, "").trim())[0] || "?").toUpperCase();
export const nm = s => `<bdi class="nt">${esc(s)}</bdi>`;
export const av = (name, cls = "") => `<span class="av ${cls}" style="--h:${hue(name)}" aria-hidden="true">${esc(initial(name))}</span>`;
export const KST = { timeZone: "Asia/Seoul" };
export const fmtKST = (iso, opt = { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }) => {
  if (!iso) return "—";
  const d = new Date(iso); if (isNaN(d)) return "—";
  return d.toLocaleString("ko-KR", { ...KST, ...opt }).replace(/\. (?=\d{1,2}:)/, " ").replace(/\. /g, ".").replace(/\.$/, "").replace(/\.(?= )/, "").replace(/\.\(/, "(");
};
export const stamp = iso => iso ? fmtKST(iso) + " KST" : "—";

export const ROLES = ["임원", "집결장", "수성장", "필드", "주유계정"];
export const UNITS = [["cav", "기마"], ["inf", "보병"], ["arc", "궁병"]];
export const LEVEL = { main: "메인", sub: "서브", ok: "가능" };
export const settings = () => ({ kingdom: KD, kvkName: "", goalMerit: 0, swarmMin: 110000000, farmMin: 20000000, source: "", sourceUrl: "", ...(S.meta.settings || {}) });
export const mlist = () => Object.values(S.members);
export const activeM = () => mlist().filter(m => m.status !== "hold");
export const byId = gid => S.members[gid];
export const gain = (m, k = "kp") => isNum(m?.[k]) && isNum(m?.[k + "Base"]) ? m[k] - m[k + "Base"] : null;
export const roleChips = (roles = [], skip) => (roles || []).filter(r => r !== skip).map(r => `<span class="chip r-${esc(r)}">${esc(r)}</span>`).join("");
export const sum = (a, f) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);

// ---------- icons ----------
const P = {
  users: '<path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1"/><circle cx="9.5" cy="7.5" r="3.5"/><path d="M21 19v-1a4 4 0 0 0-3-3.9M15.5 4.2a3.5 3.5 0 0 1 0 6.6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 21 18M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  crown: '<path d="m3 8 4 4 5-7 5 7 4-4-2 11H5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  wheat: '<path d="M12 22V8M12 8c-3 0-5-2-5-5 3 0 5 2 5 5zM12 8c3 0 5-2 5-5-3 0-5 2-5 5zM12 14c-3 0-5-2-5-5 3 0 5 2 5 5zM12 14c3 0 5-2 5-5-3 0-5 2-5 5z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  horse: '<path d="M4 20l3-7 2-1 1-5 3-3 3 1 2 3 2 2-2 2-3-1-2 3v6"/>',
  sword: '<path d="M14.5 3.5 20.5 3.5 20.5 9.5 9 21l-6-6z"/><path d="m5 13 6 6"/>',
  bow: '<path d="M4 20C4 10 10 4 20 4"/><path d="M4 20 20 4M14 4h6v6"/>',
  upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  hand: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7h-.5a6 6 0 0 1-4.6-2.2L3 15.5a1.5 1.5 0 0 1 2.3-2L8 16"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
};
export const ic = (n, cls = "") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;
export const medal = n => {
  const c = ["#e6b85c", "#b9c3d3", "#c98a56"][n - 1];
  return `<svg class="medal" viewBox="0 0 28 32" aria-label="${n}위"><path d="M14 1 26 6v10c0 8-6 13-12 15C8 29 2 24 2 16V6z" fill="${c}"/><path d="M14 4 23 8v8c0 6-4.5 10-9 12-4.5-2-9-6-9-12V8z" fill="#00000022"/><text x="14" y="21" text-anchor="middle" font-size="13" font-weight="800" fill="#1b1407">${n}</text></svg>`;
};

// ---------- aggregation (참전 시간 / 오시리스) ----------
export function applyAttend(agg, resp, sign) {
  if (!resp || resp.sid !== agg.sid) return;
  agg.n = (agg.n || 0) + sign;
  if (resp.cannot) agg.cannot = (agg.cannot || 0) + sign;
  agg.gids = agg.gids || {};
  if (sign > 0) agg.gids[resp.gid] = true; else delete agg.gids[resp.gid];
  agg.slots = agg.slots || {};
  if (!resp.cannot) for (const [i, m] of Object.entries(resp.slots || {})) {
    const s = agg.slots[i] = agg.slots[i] || { d: 0, p: 0 };
    s[m] = Math.max(0, (s[m] || 0) + sign);
  }
  agg.at = now();
}
export function applyOsiris(agg, vote, sign) {
  if (!vote || vote.rid !== agg.rid) return;
  agg.n = (agg.n || 0) + sign;
  agg.gids = agg.gids || {};
  if (sign > 0) agg.gids[vote.gid] = true; else delete agg.gids[vote.gid];
  agg.picks = agg.picks || {};
  for (const i of vote.picks || []) agg.picks[i] = Math.max(0, (agg.picks[i] || 0) + sign);
  agg.at = now();
}
export function applyPrep(agg, resp) { agg.gids = agg.gids || {}; agg.gids[resp.gid] = true; agg.n = Object.keys(agg.gids).length; agg.at = now(); }
const clean = o => JSON.parse(JSON.stringify(o));

// ---------- 로컬 미리보기 저장소 ----------
function makeLocal() {
  const KEY = "kd" + KD + "-local";
  const blank = () => ({ members: {}, farms: {}, flags: {}, reports: {}, attendResp: {}, osirisVotes: {}, prepResp: {}, meta: {} });
  let db; try { db = JSON.parse(localStorage.getItem(KEY)); } catch { }
  db = db || blank();
  let myUid; try { myUid = localStorage.getItem(KEY + "-uid"); } catch { }
  if (!myUid) { myUid = "local-" + uidGen(); try { localStorage.setItem(KEY + "-uid", myUid); } catch { } }
  let cb = () => { };
  const sync = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { }
    for (const k of Object.keys(blank())) S[k] = clean(db[k] || {});
    S.ready = true; cb();
  };
  const put = (col, id, data, merge) => { db[col] = db[col] || {}; db[col][id] = merge ? { ...(db[col][id] || {}), ...clean(data) } : clean(data); };
  return {
    mode: "local", uid: myUid,
    start(f) { cb = f; A.uid = myUid; sync(); },
    async set(col, id, data, merge = true) { put(col, String(id), data, merge); sync(); },
    async del(col, id) { delete db[col][String(id)]; sync(); },
    async setMeta(id, data, merge = true) { put("meta", id, data, merge); sync(); },
    async batch(ops) { for (const [col, id, data, merge] of ops) { if (data === null) delete db[col][String(id)]; else put(col, String(id), data, merge !== false); } sync(); },
    async submitAttend(resp) {
      const agg = clean(db.meta.attendAgg || {}); const cfg = db.meta.attendCfg || {};
      if (agg.sid !== cfg.sid) { Object.keys(agg).forEach(k => delete agg[k]); agg.sid = cfg.sid; }
      applyAttend(agg, db.attendResp[myUid], -1); applyAttend(agg, resp, 1);
      db.attendResp[myUid] = clean(resp); db.meta.attendAgg = agg; sync();
    },
    async submitOsiris(vote) {
      const agg = clean(db.meta.osirisAgg || {}); const o = db.meta.osiris || {};
      if (agg.rid !== o.rid) { Object.keys(agg).forEach(k => delete agg[k]); agg.rid = o.rid; }
      applyOsiris(agg, db.osirisVotes[myUid], -1); applyOsiris(agg, vote, 1);
      db.osirisVotes[myUid] = clean(vote); db.meta.osirisAgg = agg; sync();
    },
    async submitPrep(resp) {
      const cur = db.meta.prepCfg?.sid || "default", agg = clean(db.meta.prepAgg || {});
      if (agg.sid !== cur) { Object.keys(agg).forEach(k => delete agg[k]); agg.sid = cur; }
      applyPrep(agg, resp); db.prepResp = db.prepResp || {}; db.prepResp[myUid + "_" + resp.gid] = clean({ ...resp, uid: myUid }); db.meta.prepAgg = agg; sync();
    },
    async login() { A.admin = true; cb(); },
    async logout() { A.admin = false; cb(); },
    async wipe() { db = blank(); sync(); },
    dump() { return clean(db); },
  };
}

// ---------- Firebase 저장소 ----------
async function makeFirebase() {
  const v = "10.12.5", base = `https://www.gstatic.com/firebasejs/${v}/`;
  const [ap, fs, au] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-firestore.js"), import(base + "firebase-auth.js")]);
  const app = ap.initializeApp(CFG.firebase);
  const db = fs.getFirestore(app), auth = au.getAuth(app);
  let cb = () => { }, priv = [];
  const watchCol = (col, key = col) => fs.onSnapshot(fs.collection(db, col), snap => {
    const o = {}; snap.forEach(d => o[d.id] = d.data()); S[key] = o; if (col === "meta") S.ready = true; cb();
  }, e => console.warn(col, e));
  const watchMine = (col, user) => fs.onSnapshot(fs.doc(db, col, user.uid), d => { S[col] = d.exists() ? { [user.uid]: d.data() } : {}; cb(); }, e => console.warn(col, e));
  function watchPrivate(user) {
    priv.forEach(u => u()); priv = []; S.reports = {}; S.attendResp = {}; S.osirisVotes = {}; S.prepResp = {};
    if (A.admin) priv.push(watchCol("reports"), watchCol("attendResp"), watchCol("osirisVotes"), watchCol("prepResp"));
    else priv.push(
      fs.onSnapshot(fs.query(fs.collection(db, "prepResp"), fs.where("uid", "==", user.uid)), snap => { const o = {}; snap.forEach(d => o[d.id] = d.data()); S.prepResp = o; cb(); }, e => console.warn("prepResp", e)),
      fs.onSnapshot(fs.query(fs.collection(db, "reports"), fs.where("uid", "==", user.uid)), snap => { const o = {}; snap.forEach(d => o[d.id] = d.data()); S.reports = o; cb(); }, e => console.warn("reports", e)),
      watchMine("attendResp", user), watchMine("osirisVotes", user));
  }
  async function aggTx(respCol, aggId, keyName, cfgId, item, apply) {
    const u = auth.currentUser.uid;
    await fs.runTransaction(db, async tx => {
      const rRef = fs.doc(db, respCol, u), aRef = fs.doc(db, "meta", aggId), cRef = fs.doc(db, "meta", cfgId);
      const [r, a, c] = await Promise.all([tx.get(rRef), tx.get(aRef), tx.get(cRef)]);
      const cur = c.exists() ? c.data()[keyName] : undefined;
      let agg = a.exists() ? a.data() : {};
      if (agg[keyName] !== cur) agg = { [keyName]: cur };
      apply(agg, r.exists() ? r.data() : null, -1); apply(agg, item, 1);
      tx.set(rRef, clean(item)); tx.set(aRef, clean(agg));
    });
  }
  return {
    mode: "firebase", get uid() { return auth.currentUser?.uid; },
    start(f) {
      cb = f;
      watchCol("members"); watchCol("farms"); watchCol("flags"); watchCol("meta");
      au.onAuthStateChanged(auth, async user => {
        if (!user) { au.signInAnonymously(auth).catch(e => { console.warn(e); toast("Firebase 익명 로그인이 꺼져 있어요. README의 설정을 확인해 주세요."); }); A.admin = false; cb(); return; }
        A.uid = user.uid; A.admin = !!user.email && user.email.toLowerCase() === String(CFG.adminEmail).toLowerCase();
        watchPrivate(user); cb();
      });
    },
    set: (col, id, data, merge = true) => fs.setDoc(fs.doc(db, col, String(id)), clean(data), { merge }),
    del: (col, id) => fs.deleteDoc(fs.doc(db, col, String(id))),
    setMeta: (id, data, merge = true) => fs.setDoc(fs.doc(db, "meta", id), clean(data), { merge }),
    async batch(ops) {
      for (let i = 0; i < ops.length; i += 400) {
        const b = fs.writeBatch(db);
        for (const [col, id, data, merge] of ops.slice(i, i + 400)) {
          const ref = fs.doc(db, col, String(id));
          if (data === null) b.delete(ref); else b.set(ref, clean(data), { merge: merge !== false });
        }
        await b.commit();
      }
    },
    submitAttend: resp => aggTx("attendResp", "attendAgg", "sid", "attendCfg", resp, applyAttend),
    submitOsiris: vote => aggTx("osirisVotes", "osirisAgg", "rid", "osiris", vote, applyOsiris),
    async submitPrep(resp) {
      const u = auth.currentUser.uid;
      await fs.runTransaction(db, async tx => {
        const aRef = fs.doc(db, "meta", "prepAgg"), cRef = fs.doc(db, "meta", "prepCfg");
        const [a, c] = await Promise.all([tx.get(aRef), tx.get(cRef)]);
        const cur = (c.exists() && c.data().sid) || "default";
        let agg = a.exists() ? a.data() : {}; if (agg.sid !== cur) agg = { sid: cur };
        applyPrep(agg, resp);
        tx.set(fs.doc(db, "prepResp", u + "_" + resp.gid), clean({ ...resp, uid: u })); tx.set(aRef, clean(agg));
      });
    },
    async login(pw) { await au.signInWithEmailAndPassword(auth, CFG.adminEmail, pw); },
    async logout() { await au.signOut(auth); },
    dump() { return clean({ members: S.members, farms: S.farms, flags: S.flags, meta: S.meta }); },
  };
}

// ---------- toast / modal ----------
let tt;
export function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2600); }
let onClose = null;
export function openModal(html, { wide = false, close } = {}) {
  const m = $("#modal");
  m.innerHTML = `<div class="dlg${wide ? " wide" : ""}" role="dialog" aria-modal="true">${html}</div>`;
  m.classList.add("open"); onClose = close || null;
  const f = m.querySelector("input:not([type=hidden]),select,textarea,button.x"); f && f.focus();
}
export function closeModal() { const m = $("#modal"); m.classList.remove("open"); m.innerHTML = ""; const f = onClose; onClose = null; f && f(); }
export const dlgHead = t => `<div class="dlg-h"><h2>${esc(t)}</h2><button class="x" type="button" data-act="close" aria-label="닫기">${ic("x")}</button></div>`;
export function confirmDlg(text, ok = "확인", danger = false) {
  return new Promise(res => {
    let done = false;
    openModal(`${dlgHead("확인")}<p style="margin:0;color:var(--ink2);white-space:pre-line">${esc(text)}</p><div class="dlg-f"><button class="btn" data-act="close" type="button">취소</button><button class="btn ${danger ? "danger" : "gold"}" id="cfmOk" type="button">${esc(ok)}</button></div>`, { close: () => { if (!done) res(false); } });
    $("#cfmOk").onclick = () => { done = true; closeModal(); res(true); };
  });
}
export async function copyText(t, msg = "복사했어요") {
  try { await navigator.clipboard.writeText(t); toast(msg); } catch { toast("복사할 수 없어요: " + t); }
}

// ---------- 화면 ----------
const NAV = [["roster", "멤버 명단"], ["roles", "역할 배정"], ["war", "전쟁 준비"], ["flags", "깃발조"], ["combat", "공수성"], ["swarm", "스웜조"], ["farms", "농장 관리"], ["osiris", "오시리스"], ["contrib", "KvK 기여도"]];
const ALIAS = { exchange: "roster", kp: "roster", "attend-chart": "attend", apply: "attend", "prep-list": "prep" };
export const route = () => { const h = (location.hash || "#roster").slice(1).split("?")[0]; return ALIAS[h] || (VIEWS[h] || h === "admin" ? h : "roster"); };
export const hashRaw = () => (location.hash || "").slice(1);

let lastView = null;
export function render() {
  const v = route();
  document.body.classList.toggle("lite", !!VIEWS[v]?.lite);
  $("#brandK").textContent = KD;
  $("#tabs").innerHTML = NAV.map(([k, l]) => `<a href="#${k}" class="${k === v ? "on" : ""}">${l}</a>`).join("") + (A.admin ? `<a href="#admin" class="adm ${v === "admin" ? "on" : ""}">관리</a>` : "");
  $("#adminBtn").innerHTML = A.admin ? "로그아웃" : `${ic("shield")} 관리자 로그인`;
  $("#adminBtn").querySelector("svg")?.setAttribute("style", "width:16px;height:16px");
  $("#copyLink").hidden = !VIEWS[v]?.lite;
  const st = settings();
  const sb = $("#sampleBar");
  const local = A.store?.mode === "local";
  sb.hidden = !(st.sample || local);
  sb.innerHTML = st.sample ? `<div><span>예시 데이터로 보여주는 중이에요. 실제 명단을 넣으려면 관리 → "예시 데이터 지우기" 후 데이터 가져오기를 해 주세요.</span></div>`
    : local ? `<div><span>미리보기 모드: 데이터가 이 브라우저에만 저장돼요. 연맹원과 같이 쓰려면 README대로 Firebase를 연결해 주세요.</span>${mlist().length ? "" : `<button class="btn sm line" data-act="loadSample" type="button">예시 데이터 넣어 보기</button>`}</div>` : "";
  const view = v === "admin" && !A.admin ? VIEWS.roster : (VIEWS[v] || VIEWS.roster);
  const hero = view.hero ? view.hero() : { title: "", stats: [] };
  $("#heroKicker").textContent = hero.kicker || `JST · KINGDOM ${KD}`;
  $("#heroTitle").textContent = hero.title;
  $("#heroStats").innerHTML = (hero.stats || []).map(s => { if (s === "br") return `<i class="hbreak" aria-hidden="true"></i>`; const [i, l, val, unit] = s; return `<div class="hstat">${ic(i)}<span>${esc(l)}</span><b class="num">${esc(val)}</b>${unit ? `<small>${esc(unit)}</small>` : ""}</div>`; }).join("") + (hero.extra || "");
  document.title = `${hero.title} · Kingdom ${KD}`;
  // 포커스 유지
  const ae = document.activeElement, aid = ae && ae.id && $("#main").contains(ae) ? ae.id : null;
  const sel = aid && "selectionStart" in ae ? [ae.selectionStart, ae.selectionEnd] : null;
  $("#main").innerHTML = S.ready ? view.render() : `<div class="empty">불러오는 중입니다…</div>`;
  view.after && view.after();
  if (aid) { const el = document.getElementById(aid); if (el) { el.focus(); if (sel) try { el.setSelectionRange(...sel); } catch { } } }
  if (lastView !== v) { lastView = v; window.scrollTo(0, 0); }
}
let raf = 0;
export const rerender = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (composing) { pendingRender = true; return; } render(); }); };
// 한글 입력 중(조합 중)에는 화면을 다시 그리지 않아요. 다시 그리면 글자가 ㅅㅏㄹ처럼 풀려요.
let composing = false, pendingRender = false;
document.addEventListener("compositionstart", () => { composing = true; });
document.addEventListener("compositionend", () => { composing = false; if (pendingRender) { pendingRender = false; setTimeout(rerender, 400); } });

// ---------- 검색: 화면을 다시 그리지 않고 바로 거르기 ----------
export const qText = (...parts) => parts.filter(x => x != null && x !== "").join(" ").toLowerCase();
export const qHit = (text, q) => { const v = String(q || "").trim().toLowerCase(); return !v || text.includes(v); };
export const qAttr = (text, q) => `data-q="${esc(text)}"${qHit(text, q) ? "" : " hidden"}`;
export const qEmpty = (q, items, msg = "검색 결과가 없어요", cls = "empty") => { const any = items.some(t => qHit(t, q)); return `<div class="${cls}" data-qempty${items.length && !any ? "" : " hidden"}>${msg}</div>`; };
export function applySearch(q, root = $("#main")) {
  let total = 0, shown = 0;
  root.querySelectorAll("[data-q]").forEach(e => { total++; const hit = qHit(e.dataset.q, q); e.hidden = !hit; if (hit) shown++; });
  root.querySelectorAll("[data-qgroup]").forEach(g => { g.hidden = !g.querySelector("[data-q]:not([hidden])"); });
  root.querySelectorAll("[data-qempty]").forEach(e => { e.hidden = !(total && !shown); });
  root.querySelectorAll("[data-qcount]").forEach(e => { e.textContent = e.dataset.qcount.replace("{n}", shown); });
}
export function bindSearch(id, key) {
  const el = document.getElementById(id); if (!el) return;
  el.addEventListener("input", () => { UI[key] = el.value; applySearch(el.value); });
}

// ---------- 공통 이벤트 ----------
export const ACTS = {};
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (!el) { if (e.target.id === "modal") closeModal(); return; }
  const a = el.dataset.act;
  if (a === "close") { closeModal(); return; }
  if (ACTS[a]) { e.preventDefault(); ACTS[a](el, e); }
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#modal").classList.contains("open")) closeModal(); });
ACTS.copy = el => copyText(el.dataset.v, "ID를 복사했어요");

export function adminLoginDlg() {
  if (A.admin) { A.store.logout(); toast("로그아웃했어요"); return; }
  if (A.store.mode === "local") {
    openModal(`${dlgHead("관리자 로그인")}<p class="note" style="margin:0 0 14px">미리보기 모드에서는 비밀번호 없이 관리자 기능을 써 볼 수 있어요. Firebase를 연결하면 실제 비밀번호가 필요해요.</p><div class="dlg-f"><button class="btn gold" id="lgo" type="button">관리자로 보기</button></div>`);
    $("#lgo").onclick = async () => { await A.store.login(); closeModal(); toast("관리자 모드"); };
    return;
  }
  openModal(`${dlgHead("관리자 로그인")}<form id="lgf"><label class="f">관리자 비밀번호<input class="in" type="password" id="lgpw" autocomplete="current-password" required></label><p class="sub" id="lgerr" role="alert"></p><button class="btn gold" style="width:100%" type="submit">로그인</button></form>`);
  $("#lgf").onsubmit = async ev => {
    ev.preventDefault();
    if (!CFG.adminEmail) { $("#lgerr").textContent = "config.js 에 adminEmail 이 비어 있어요."; return; }
    try { await A.store.login($("#lgpw").value); closeModal(); toast("로그인했어요"); }
    catch (err) { $("#lgerr").textContent = "비밀번호가 맞지 않아요."; }
  };
}

export async function boot() {
  try { A.store = CFG.firebase ? await makeFirebase() : makeLocal(); }
  catch (e) { console.error(e); A.store = makeLocal(); toast("Firebase에 연결하지 못해 미리보기 모드로 열었어요."); }
  $("#adminBtn").onclick = adminLoginDlg;
  $("#copyLink").onclick = () => copyText(location.origin + location.pathname + "#" + (route() === "attend" ? "attend" : route()), "링크를 복사했어요");
  addEventListener("hashchange", render);
  A.store.start(rerender);
  render();
}
