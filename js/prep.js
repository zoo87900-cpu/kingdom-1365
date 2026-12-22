// KvK 사전 조사: 연맹원이 자원·가속 보유량을 입력 (로그인 없이 프로필 선택). 개별 값은 관리자만 봄.
import { nm, S, UI, A, VIEWS, ACTS, KD, $, esc, nf, sn, isNum, now, av, ic, stamp, activeM, byId, toast, rerender, hashRaw, copyText } from "./core.js";

export const RES = [["food", "옥수수 (식량)"], ["wood", "목재"], ["stone", "석재"], ["gold", "금"], ["gems", "보석"]];
export const SP = [["uni", "일반 가속"], ["build", "건설 가속"], ["research", "연구 가속"], ["train", "훈련 가속"], ["heal", "치료 가속"]];

// "35억 2000만", "1.2B", "350M", "350,000,000" 모두 읽기
export function parseAmount(v) {
  const t = String(v ?? "").trim().replace(/,/g, "");
  if (!t) return null;
  if (/[억만]/.test(t)) {
    let n = 0, ok = false;
    for (const [, x, u] of t.matchAll(/(\d+(?:\.\d+)?)\s*(억|만)?/g)) { ok = true; n += parseFloat(x) * (u === "억" ? 1e8 : u === "만" ? 1e4 : 1); }
    return ok ? Math.round(n) : null;
  }
  const m = t.match(/^(\d+(?:\.\d+)?)\s*([kmbt])?$/i);
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * ({ k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[(m[2] || "").toLowerCase()] || 1));
}
// "152.5", "152일 4시간", "152d 4h", "152일 04:30:00" → 일(소수)
export function parseDays(v) {
  const t = String(v ?? "").trim().replace(/,/g, "");
  if (!t) return null;
  if (/^\d+(\.\d+)?$/.test(t)) return +parseFloat(t).toFixed(2);
  const d = t.match(/(\d+(?:\.\d+)?)\s*(일|d)/i), h = t.match(/(\d+(?:\.\d+)?)\s*(시간|h)/i), mi = t.match(/(\d+)\s*(분|m(?!s))/i), clk = t.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!d && !h && !mi && !clk) return null;
  let n = d ? parseFloat(d[1]) : 0;
  if (clk) n += (+clk[1]) / 24 + (+clk[2]) / 1440; else { if (h) n += parseFloat(h[1]) / 24; if (mi) n += (+mi[1]) / 1440; }
  return +n.toFixed(2);
}
const dd = n => isNum(n) ? `${nf(Math.round(n * 10) / 10)}일` : "—";

const cfg = () => S.meta.prepCfg || {};
const sid = () => cfg().sid || "default";
const agg = () => { const g = S.meta.prepAgg || {}; return g.sid === sid() ? g : { n: 0, gids: {} }; };
const isOpen = () => cfg().open !== false;
const resps = () => Object.values(S.prepResp || {}).filter(r => (r.sid || "default") === sid());
const latestByGid = () => { const o = {}; for (const r of resps()) if (!o[r.gid] || String(r.at) > String(o[r.gid].at)) o[r.gid] = r; return o; };
const back = `${ic("chev").replace("<svg", '<svg style="transform:rotate(180deg);width:16px;height:16px"')}`;

function ring(n, total) {
  const p = total ? Math.min(1, n / total) : 0, c = 2 * Math.PI * 29;
  return `<div class="resp"><div class="t">응답 현황<b class="num">${n} <small style="font-size:14px;color:var(--ink2)">/ ${total}명</small></b></div><div class="ring"><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="29" fill="none" stroke="#3a2940" stroke-width="7"/><circle cx="35" cy="35" r="29" fill="none" stroke="var(--mint)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * p} ${c}"/></svg><b>${Math.round(p * 100)}%</b></div></div>`;
}

function grid() {
  const q = (UI.prq || "").toLowerCase(), g = agg();
  const list = activeM().filter(m => !q || String(m.name).toLowerCase().includes(q) || String(m.gid).includes(q)).sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"));
  return `<div class="bar"><div><h2 class="h2" style="margin:0">내 프로필 선택</h2><p class="sub" style="margin:4px 0 0">닉네임과 ID를 확인하고 본인 프로필을 눌러 주세요. 부캐·농장도 각각 입력할 수 있어요.</p></div>
    <label class="search">${ic("search")}<input class="in" id="prq" type="search" value="${esc(UI.prq || "")}" placeholder="닉네임 또는 ID 검색" aria-label="멤버 검색"></label></div>
  ${list.length ? `<div class="pgrid">${list.map(m => { const done = !!g.gids?.[m.gid]; return `<button class="pcard" type="button" data-act="prPick" data-gid="${esc(m.gid)}">${av(m.name, "lg")}<b>${nm(m.name)}</b><small class="num">#${esc(m.gid)}</small><em class="${done ? "done" : ""}">${done ? "응답 완료 ✓" : "보유량 입력 ›"}</em></button>`; }).join("")}</div>`
    : `<div class="card card-b empty">${activeM().length ? "검색 결과가 없어요" : "아직 명단이 없어요. 관리자에게 문의해 주세요."}</div>`}
  <p class="sub" style="text-align:center">로그인 없이 입력해요. 수정할 때도 같은 기기와 브라우저를 사용해 주세요. 입력한 숫자는 관리자만 볼 수 있어요.</p>`;
}

function form() {
  const gid = UI.pr, m = byId(gid) || { name: gid };
  const prev = Object.values(S.prepResp || {}).find(r => r.gid === gid && r.uid === A.uid && (r.sid || "default") === sid()) || {};
  const inp = (k, l, val, hint, mode) => `<label class="f">${l}<input class="in num" id="p_${k}" inputmode="${mode}" autocomplete="off" placeholder="${esc(hint)}" value="${esc(val ?? "")}"></label>`;
  return `<div class="bar"><div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b style="font-size:17px">${nm(m.name)}</b><div class="sub num">#${esc(gid)}</div></div></div><button class="btn" data-act="prBack" type="button">프로필 변경</button></div>
  <form id="pf">
    <section class="card card-b"><h3 style="margin:0 0 4px">${ic("wheat").replace("<svg", '<svg style="width:18px;height:18px;vertical-align:-3px"')} 자원 보유량</h3>
      <p class="sub" style="margin:0 0 12px">가방(아이템) 속 자원 + 도시에 있는 자원을 합친 값이에요. 1.2B, 350M, 35억 2000만처럼 써도 돼요.</p>
      <div class="fgrid">${RES.map(([k, l]) => inp(k, l, isNum(prev.res?.[k]) ? sn(prev.res[k]) : "", k === "gems" ? "예: 25000" : "예: 1.2B", "text")).join("")}</div></section>
    <section class="card card-b"><h3 style="margin:0 0 4px">${ic("clock").replace("<svg", '<svg style="width:18px;height:18px;vertical-align:-3px"')} 가속 보유량</h3>
      <p class="sub" style="margin:0 0 12px">아이템 → 가속에 보이는 합계를 일 단위로 넣어 주세요. 소수로 써도 되고, 일·시간으로 써도 돼요.</p>
      <div class="fgrid">${SP.map(([k, l]) => inp(k, l + " (일)", isNum(prev.sp?.[k]) ? prev.sp[k] : "", "예: 152.5", "decimal")).join("")}</div>
      <label class="f" style="margin-top:12px">메모 (선택)<input class="in" id="p_note" maxlength="160" value="${esc(prev.note || "")}" placeholder="예: 금 상자 미개봉 포함"></label></section>
    <div class="sticky-sub"><span class="sub">${prev.at ? `마지막 제출 ${esc(stamp(prev.at))}` : "입력한 숫자는 관리자만 볼 수 있어요."}</span><button class="btn gold" id="pSubmit" type="submit">${ic("check").replace("<svg", '<svg style="width:16px;height:16px"')} 제출하기</button></div>
  </form>`;
}

function table() {
  const by = latestByGid(), act = activeM(), rows = Object.values(by).map(r => ({ r, m: byId(r.gid) || { name: "#" + r.gid, gid: r.gid } }));
  const sk = UI.prSort || "food";
  const val = x => RES.some(([k]) => k === sk) ? x.r.res?.[sk] : sk === "rsum" ? ["food", "wood", "stone", "gold"].reduce((a, k) => a + (x.r.res?.[k] || 0), 0) : x.r.sp?.[sk];
  rows.sort((a, b) => (val(b) ?? -1) - (val(a) ?? -1));
  const tot = {}; for (const [k] of RES) tot[k] = rows.reduce((a, x) => a + (x.r.res?.[k] || 0), 0); for (const [k] of SP) tot[k] = rows.reduce((a, x) => a + (x.r.sp?.[k] || 0), 0);
  const missing = act.filter(m => !by[m.gid]);
  const th = (k, l) => `<th><button type="button" class="${sk === k ? "on" : ""}" data-act="prSort" data-v="${k}">${l}${sk === k ? "<span> ↓</span>" : ""}</button></th>`;
  return `<section class="kpbox" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px">${RES.slice(0, 4).map(([k, l]) => `<div><div class="lbl sub">${l} 합계</div><b style="font-size:20px" class="num">${sn(tot[k])}</b></div>`).join("")}<div><div class="lbl sub">일반 가속 합계</div><b style="font-size:20px" class="num">${dd(tot.uni)}</b></div></section>
  <section class="card"><div class="card-h"><h2>${ic("chart")}개인별 보유 현황 <span class="cnt-g">${rows.length}명</span></h2><div class="right" style="display:flex;gap:8px"><button class="btn" data-act="prCsv" type="button">CSV 받기</button></div></div>
    ${rows.length ? `<div class="tscroll"><table class="ptable"><thead><tr><th>멤버</th>${th("rsum", "자원 합계")}${RES.map(([k, l]) => th(k, l.replace(/ \(.*\)/, ""))).join("")}${SP.map(([k, l]) => th(k, l.replace(" 가속", ""))).join("")}<th>제출</th></tr></thead>
    <tbody>${rows.map(x => `<tr><td><div style="display:flex;gap:8px;align-items:center">${av(x.m.name, "sm")}<div><b>${nm(x.m.name)}</b><div class="sub num">#${esc(x.r.gid)}</div>${x.r.note ? `<div class="sub">${esc(x.r.note)}</div>` : ""}</div></div></td>
      <td class="num">${sn(["food", "wood", "stone", "gold"].reduce((a, k) => a + (x.r.res?.[k] || 0), 0))}</td>${RES.map(([k]) => `<td class="num">${sn(x.r.res?.[k])}</td>`).join("")}${SP.map(([k]) => `<td class="num">${dd(x.r.sp?.[k])}</td>`).join("")}<td class="sub num">${esc(stamp(x.r.at).replace(" KST", ""))}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td><b>합계</b></td><td class="num"><b>${sn(["food", "wood", "stone", "gold"].reduce((a, k) => a + tot[k], 0))}</b></td>${RES.map(([k]) => `<td class="num"><b>${sn(tot[k])}</b></td>`).join("")}${SP.map(([k]) => `<td class="num"><b>${dd(tot[k])}</b></td>`).join("")}<td></td></tr></tfoot></table></div>` : `<div class="card-b empty">아직 응답이 없어요.</div>`}</section>
  <section class="card"><div class="card-h"><h2>${ic("user")}미응답 <span class="cnt-g">${missing.length}명</span></h2><div class="right"><button class="btn" data-act="prLink" type="button">${ic("link").replace("<svg", '<svg style="width:14px;height:14px"')} 조사 링크 복사</button></div></div>
    <div class="card-b">${missing.length ? `<div class="mgrid">${missing.map(m => `<span class="mchip static">${av(m.name, "sm")}<span><b>${nm(m.name)}</b><small class="num">#${esc(m.gid)}</small></span></span>`).join("")}</div>` : `<div class="sub">모두 응답했어요.</div>`}</div></section>`;
}

VIEWS.prep = {
  lite: true,
  hero() { return { kicker: `KINGDOM ${KD} · KVK`, title: cfg().title || "KvK 사전 조사", stats: [], extra: `<p style="margin:-6px 0 0;color:var(--ink2)">KvK 시작 전에 자원과 가속 보유량을 알려 주세요.</p>` }; },
  render() {
    const list = hashRaw() === "prep-list" && A.admin;
    const top = `<div class="bar"><a class="btn ghost sm" href="#war">${back} 전쟁 준비</a>${ring(agg().n || 0, activeM().length)}</div>
      ${A.admin ? `<nav class="bigseg"><a href="#prep" class="${list ? "" : "on"}">${ic("user").replace("<svg", '<svg style="width:18px;height:18px"')} 입력하기</a><a href="#prep-list" class="${list ? "on" : ""}">${ic("chart").replace("<svg", '<svg style="width:18px;height:18px"')} 전체 현황 (관리자)</a></nav>` : ""}`;
    if (list) return top + table();
    if (!isOpen()) return top + `<div class="card card-b empty">조사가 마감됐어요.</div>`;
    return top + (UI.pr ? form() : grid());
  },
  after() {
    const q = $("#prq"); if (q) q.oninput = () => { UI.prq = q.value; rerender(); };
    const f = $("#pf"); if (!f) return;
    f.onsubmit = async e => {
      e.preventDefault();
      const res = {}, sp = {}, bad = [];
      for (const [k, l] of RES) { const raw = $("#p_" + k).value; const v = parseAmount(raw); if (raw.trim() && v === null) bad.push(l); else if (v !== null) res[k] = v; }
      for (const [k, l] of SP) { const raw = $("#p_" + k).value; const v = parseDays(raw); if (raw.trim() && v === null) bad.push(l); else if (v !== null) sp[k] = v; }
      if (bad.length) return toast(`숫자를 읽지 못했어요: ${bad.join(", ")}`);
      if (!Object.keys(res).length && !Object.keys(sp).length) return toast("숫자를 하나 이상 넣어 주세요");
      const b = $("#pSubmit"); b.disabled = true;
      try { await A.store.submitPrep({ sid: sid(), gid: UI.pr, res, sp, note: $("#p_note").value.trim(), at: now() }); UI.pr = null; toast("제출했어요. 고마워요!"); rerender(); window.scrollTo(0, 0); }
      catch (err) { console.error(err); toast("제출하지 못했어요. 잠시 후 다시 해 주세요."); b.disabled = false; }
    };
  },
};
ACTS.prPick = el => { UI.pr = el.dataset.gid; rerender(); window.scrollTo(0, 0); };
ACTS.prBack = () => { UI.pr = null; rerender(); };
ACTS.prSort = el => { UI.prSort = el.dataset.v; rerender(); };
ACTS.prLink = () => copyText(location.origin + location.pathname + "#prep", "조사 링크를 복사했어요");
ACTS.prCsv = () => {
  const by = latestByGid(), q = s => `"${String(s ?? "").replace(/"/g, '""')}"`;
  const head = ["ID", "닉네임", ...RES.map(([, l]) => l), ...SP.map(([, l]) => l + "(일)"), "메모", "제출(KST)"];
  const lines = Object.values(by).map(r => [r.gid, q(byId(r.gid)?.name || ""), ...RES.map(([k]) => r.res?.[k] ?? ""), ...SP.map(([k]) => r.sp?.[k] ?? ""), q(r.note), q(stamp(r.at))].join(","));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + [head.join(","), ...lines].join("\n")], { type: "text/csv" }));
  a.download = `kingdom_${KD}_kvk_prep.csv`; document.body.appendChild(a); a.click(); a.remove();
};
