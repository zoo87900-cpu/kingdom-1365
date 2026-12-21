// 연맹원 입력 화면: 참전 시간 조사, KvK 기록 제출, 오시리스 응답 (로그인 없이 프로필 선택)
import { S, UI, A, VIEWS, ACTS, KD, $, esc, nf, isNum, toInt, now, av, ic, stamp, fmtKST, activeM, byId, openModal, closeModal, dlgHead, toast, rerender, hashRaw, copyText } from "./core.js";

const W = ["일", "월", "화", "수", "목", "금", "토"];
const kstParts = d => { const k = new Date(d.getTime() + 9 * 3600e3); return { y: k.getUTCFullYear(), mo: k.getUTCMonth() + 1, d: k.getUTCDate(), h: k.getUTCHours(), w: W[k.getUTCDay()] }; };
const dayLabel = d => { const p = kstParts(d); return `${p.mo}/${p.d}(${p.w})`; };
const hh = n => String(n).padStart(2, "0");

// ---------- 프로필 선택 ----------
function profileGrid(status, act, note) {
  const q = (UI.pq || "").toLowerCase();
  const list = activeM().filter(m => !q || String(m.name).toLowerCase().includes(q) || String(m.gid).includes(q)).sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"));
  return `<div class="bar"><div><h2 class="h2" style="margin:0">내 프로필 선택</h2><p class="sub" style="margin:4px 0 0">닉네임과 ID를 확인하고 본인 프로필을 눌러 주세요.</p></div>
    <label class="search">${ic("search")}<input class="in" id="pq" type="search" value="${esc(UI.pq || "")}" placeholder="닉네임 또는 ID 검색" aria-label="멤버 검색"></label></div>
  ${list.length ? `<div class="pgrid">${list.map(m => { const [t, done] = status(m); return `<button class="pcard" type="button" data-act="${act}" data-gid="${esc(m.gid)}">${av(m.name, "lg")}<b>${esc(m.name)}</b><small class="num">#${esc(m.gid)}</small><em class="${done ? "done" : ""}">${esc(t)} ${done ? "✓" : "›"}</em></button>`; }).join("")}</div>` : `<div class="card card-b empty">${activeM().length ? "검색 결과가 없어요" : "아직 명단이 없어요. 관리자에게 문의해 주세요."}</div>`}
  <p class="sub" style="text-align:center">${note}</p>`;
}
const bindPq = () => { const q = $("#pq"); if (q) q.oninput = () => { UI.pq = q.value; rerender(); }; };
const ring = (n, total) => { const p = total ? Math.min(1, n / total) : 0, c = 2 * Math.PI * 29;
  return `<div class="resp"><div class="t">응답 현황<b class="num">${n} <small style="font-size:14px;color:var(--ink2)">/ ${total}명</small></b></div><div class="ring"><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="29" fill="none" stroke="#23324b" stroke-width="7"/><circle cx="35" cy="35" r="29" fill="none" stroke="var(--mint)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * p} ${c}"/></svg><b>${Math.round(p * 100)}%</b></div></div>`; };

// ================= 참전 시간 조사 =================
const cfg = () => S.meta.attendCfg || null;
const agg = () => { const c = cfg(), g = S.meta.attendAgg || {}; return c && g.sid === c.sid ? g : { n: 0, gids: {}, slots: {} }; };
const slotTime = (c, i) => new Date(new Date(c.start).getTime() + i * 3600e3);
const myResp = () => { const r = S.attendResp[A.uid]; return r && r.sid === cfg()?.sid ? r : null; };
const periodText = c => { const s = new Date(c.start), e = slotTime(c, c.days * 24); return `${dayLabel(s)} ${hh(kstParts(s).h)}:00 ~ ${dayLabel(e).replace(/\(.\)$/, "")} ${hh(kstParts(e).h)}:00 · 한국시간(KST)`; };

VIEWS.attend = {
  lite: true,
  hero() { const c = cfg(); return { kicker: `KINGDOM ${KD} · ${c?.target || "전원 대상"}`, title: c?.title || "참전 시간 조사", stats: [], extra: c ? `<p style="margin:-6px 0 0;color:var(--ink2)">${esc(periodText(c))}</p>` : "" }; },
  render() {
    const c = cfg();
    if (!c) return `<div class="card card-b empty">진행 중인 참전 시간 조사가 없어요.${A.admin ? `<div style="margin-top:12px"><a class="btn line" href="#admin">관리에서 조사 만들기</a></div>` : ""}<div style="margin-top:12px"><a class="btn" href="#war">전쟁 준비로 돌아가기</a></div></div>`;
    const chart = hashRaw() === "attend-chart" || c.open === false;
    return `<div class="bar"><a class="btn ghost sm" href="#war">${ic("chev").replace("<svg", '<svg style="transform:rotate(180deg);width:16px;height:16px"')} 전쟁 준비</a>${ring(agg().n || 0, activeM().length)}</div>
      <nav class="bigseg"><a href="#attend" class="${chart ? "" : "on"}">${ic("user").replace("<svg", '<svg style="width:18px;height:18px"')} 내 시간 입력</a><a href="#attend-chart" class="${chart ? "on" : ""}">${ic("chart").replace("<svg", '<svg style="width:18px;height:18px"')} 시간별 인원</a></nav>
      ${c.open === false && hashRaw() !== "attend-chart" ? `<div class="note">조사가 마감됐어요. 결과만 볼 수 있어요.</div>` : ""}
      ${chart ? chartView(c) : UI.ad && UI.ad.sid === c.sid ? editor(c) : profileGrid(m => agg().gids?.[m.gid] ? ["응답 완료", true] : ["시간 입력", false], "attendPick", "첫 응답은 로그인 없이 등록합니다. 수정할 때도 같은 기기와 브라우저를 사용해 주세요.")}`;
  },
  after() { bindPq(); bindPaint(); },
};
ACTS.attendPick = el => {
  const c = cfg(), r = myResp(), gid = el.dataset.gid;
  UI.ad = { sid: c.sid, gid, mode: "d", slots: r && r.gid === gid ? { ...(r.slots || {}) } : {}, cannot: r && r.gid === gid ? !!r.cannot : false };
  rerender(); window.scrollTo(0, 0);
};
ACTS.attendBack = () => { UI.ad = null; rerender(); };
ACTS.amode = el => { UI.ad.mode = el.dataset.v; rerender(); };
ACTS.aclear = () => { UI.ad.slots = {}; rerender(); };

function groupsFor(c, day) {
  const out = []; const first = slotTime(c, day * 24);
  for (let g = 0; g < 4; g++) {
    const i0 = day * 24 + g * 6, t = slotTime(c, i0), p = kstParts(t);
    const name = p.h < 6 ? "새벽" : p.h < 12 ? "오전" : p.h < 18 ? "오후" : "저녁";
    const label = kstParts(first).d !== p.d ? `${dayLabel(t)} · ${name}` : name;
    out.push([label, [0, 1, 2, 3, 4, 5].map(k => i0 + k)]);
  }
  return out;
}
const TLBL = { d: "직접", p: "파일럿" };
function ranges(c, slots) {
  const keys = Object.keys(slots).map(Number).sort((a, b) => a - b), out = [];
  for (const k of keys) { const last = out[out.length - 1]; if (last && last.e === k && last.m === slots[k]) last.e = k + 1; else out.push({ s: k, e: k + 1, m: slots[k] }); }
  return out.map(r => `${dayLabel(slotTime(c, r.s))} ${hh(kstParts(slotTime(c, r.s)).h)}:00 ~ ${hh(kstParts(slotTime(c, r.e)).h)}:00 · ${TLBL[r.m]}`);
}
function editor(c) {
  const d = UI.ad, m = byId(d.gid) || { name: d.gid }, tot = Object.keys(d.slots).length, dn = Object.values(d.slots).filter(x => x === "d").length;
  return `<div class="bar"><div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b style="font-size:17px">${esc(m.name)}</b><div class="sub num">#${esc(d.gid)}</div></div></div><button class="btn" data-act="attendBack" type="button">프로필 변경</button></div>
  <div class="modes" role="group" aria-label="입력 방식">
    <button type="button" class="d ${d.mode === "d" ? "on" : ""}" data-act="amode" data-v="d" aria-pressed="${d.mode === "d"}">${ic("hand").replace("<svg", '<svg style="width:18px;height:18px;vertical-align:-3px"')} 직접 플레이</button>
    <button type="button" class="p ${d.mode === "p" ? "on" : ""}" data-act="amode" data-v="p" aria-pressed="${d.mode === "p"}">${ic("user").replace("<svg", '<svg style="width:18px;height:18px;vertical-align:-3px"')} 파일럿</button>
    <button type="button" class="e ${d.mode === "x" ? "on" : ""}" data-act="amode" data-v="x" aria-pressed="${d.mode === "x"}">${ic("minus").replace("<svg", '<svg style="width:18px;height:18px;vertical-align:-3px"')} 지우기</button></div>
  <p class="sub" style="margin:0">방식을 고른 뒤 시간을 누르거나 가로로 드래그하세요. 한 칸은 1시간입니다. 파일럿은 다른 사람이 대신 접속하는 시간이에요.</p>
  <div class="days">${[...Array(c.days)].map((_, day) => { const s = slotTime(c, day * 24), e = slotTime(c, day * 24 + 24); return `<section class="day"><div class="day-h"><h3>${day + 1}일차</h3><span>${dayLabel(s)} ${hh(kstParts(s).h)}시 ~ ${dayLabel(e)} ${hh(kstParts(e).h)}시</span></div>
    <div class="strip" aria-hidden="true">${[...Array(24)].map((_, k) => `<i class="${d.slots[day * 24 + k] || ""}" data-strip="${day * 24 + k}"></i>`).join("")}</div>
    ${groupsFor(c, day).map(([l, idx]) => `<div class="blk">${esc(l)}</div><div class="hours">${idx.map(i => { const t = slotTime(c, i), h = kstParts(t).h; return `<button type="button" class="${d.slots[i] || ""}" data-slot="${i}" ${d.cannot ? "disabled" : ""} aria-label="${dayLabel(t)} ${hh(h)}:00 ~ ${hh((h + 1) % 24)}:00 ${d.slots[i] ? TLBL[d.slots[i]] : "미참여"}"><b>${hh(h)}</b><small>시</small></button>`; }).join("")}</div>`).join("")}</section>`; }).join("")}</div>
  <section class="card card-b"><div class="bar"><h3 style="margin:0">선택한 시간</h3><button class="btn sm ghost" data-act="aclear" type="button">${ic("refresh").replace("<svg", '<svg style="width:15px;height:15px"')} 전체 지우기</button></div>
    <div id="rangeList" style="margin:10px 0">${tot && !d.cannot ? ranges(c, d.slots).map(r => `<div class="num" style="padding:4px 0">${esc(r)}</div>`).join("") : `<p class="sub" style="margin:0">${d.cannot ? "이번 전쟁에 참여하지 않는 것으로 제출해요." : "참여할 시간을 선택해 주세요."}</p>`}</div>
    <label class="check" style="border-top:1px solid var(--line);padding-top:12px"><input type="checkbox" id="acannot" ${d.cannot ? "checked" : ""}> 이번 전쟁에 참여할 수 없습니다</label>
    <p class="sub" style="margin:6px 0 0">제출 후에도 이 브라우저에서 수정할 수 있습니다. 시간별 인원 차트에는 합계만 공개됩니다.</p></section>
  <div class="sticky-sub"><div><b id="aTot">총 ${d.cannot ? 0 : tot}시간</b><div class="sub" id="aSub">직접 ${d.cannot ? 0 : dn}시간 · 파일럿 ${d.cannot ? 0 : tot - dn}시간</div></div><button class="btn gold" id="aSubmit" type="button" ${tot || d.cannot ? "" : "disabled"}>${ic("check").replace("<svg", '<svg style="width:16px;height:16px"')} 응답 제출</button></div>`;
}
function bindPaint() {
  const d = UI.ad, c = cfg(); if (!d || !$("#aSubmit")) return;
  let painting = false;
  const apply = btn => { const i = btn.dataset.slot; if (d.mode === "x") delete d.slots[i]; else d.slots[i] = d.mode;
    btn.className = d.slots[i] || ""; const s = document.querySelector(`[data-strip="${i}"]`); if (s) s.className = d.slots[i] || "";
    const tot = Object.keys(d.slots).length, dn = Object.values(d.slots).filter(x => x === "d").length;
    $("#aTot").textContent = `총 ${tot}시간`; $("#aSub").textContent = `직접 ${dn}시간 · 파일럿 ${tot - dn}시간`; $("#aSubmit").disabled = !tot; };
  document.querySelectorAll(".hours").forEach(h => {
    h.addEventListener("pointerdown", e => { const b = e.target.closest("button[data-slot]"); if (!b || b.disabled) return; painting = true; h.setPointerCapture?.(e.pointerId); apply(b); e.preventDefault(); });
    h.addEventListener("pointermove", e => { if (!painting) return; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("button[data-slot]"); if (el && !el.disabled && (d.mode === "x" ? d.slots[el.dataset.slot] : d.slots[el.dataset.slot] !== d.mode)) apply(el); });
    const end = () => { if (painting) { painting = false; rerender(); } };
    h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
    h.addEventListener("keydown", e => { const b = e.target.closest("button[data-slot]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); apply(b); rerender(); } });
  });
  $("#acannot").onchange = e => { d.cannot = e.target.checked; rerender(); };
  $("#aSubmit").onclick = async () => {
    if (c.open === false) return toast("조사가 마감됐어요");
    $("#aSubmit").disabled = true;
    try { await A.store.submitAttend({ sid: c.sid, gid: d.gid, slots: d.cannot ? {} : d.slots, cannot: d.cannot, at: now() }); UI.ad = null; toast("응답을 제출했어요. 고마워요!"); location.hash = "#attend-chart"; }
    catch (e) { console.error(e); toast("제출하지 못했어요. 잠시 후 다시 해 주세요."); $("#aSubmit").disabled = false; }
  };
}
function chartView(c) {
  const g = agg(), n = c.days * 24, tot = i => (g.slots?.[i]?.d || 0) + (g.slots?.[i]?.p || 0);
  let mx = 0, mi = -1; for (let i = 0; i < n; i++) if (tot(i) > mx) { mx = tot(i); mi = i; }
  const scale = Math.max(1, mx);
  if (UI.asel == null || UI.asel >= n) UI.asel = mi >= 0 ? mi : 0;
  const lbl = i => { const t = slotTime(c, i), h = kstParts(t).h; return `${dayLabel(t)} ${hh(h)}:00 ~ ${hh((h + 1) % 24)}:00`; };
  return `<div class="bar"><div><h2 class="h2" style="margin:0">시간별 예상 인원</h2><p class="sub" style="margin:4px 0 0">신청한 시간 기준입니다. 막대를 누르면 방식별 인원을 볼 수 있습니다.</p></div>
    <div class="right"><button class="btn" data-act="arefresh" type="button" aria-label="현황 새로고침">${ic("refresh").replace("<svg", '<svg style="width:16px;height:16px"')}</button><button class="btn" data-act="ashare" type="button">${ic("link").replace("<svg", '<svg style="width:16px;height:16px"')} 현황 공유</button></div></div>
  <section class="kpbox" style="grid-template-columns:repeat(3,minmax(0,1fr));display:grid"><div><div class="lbl sub">참여 예정</div><b style="font-size:22px">${(g.n || 0) - (g.cannot || 0)}명</b></div><div><div class="lbl sub">최대 인원</div><b style="font-size:22px">${mx}명</b></div><div><div class="lbl sub">최다 참여 시간</div><b style="font-size:20px" class="gold-t">${mi >= 0 && mx ? `${dayLabel(slotTime(c, mi))} ${hh(kstParts(slotTime(c, mi)).h)}시` : "—"}</b></div></section>
  <div class="bar"><div class="legend"><span><i style="background:var(--mint)"></i>직접 플레이</span><span><i style="background:#f4c96f"></i>파일럿</span></div><span class="sub">단위 · 명 / 한국시간</span></div>
  ${[...Array(c.days)].map((_, day) => { const s = slotTime(c, day * 24), e = slotTime(c, day * 24 + 24); const sel = UI.asel >= day * 24 && UI.asel < day * 24 + 24 ? UI.asel : null; return `<section class="day"><div class="day-h"><h3>${day + 1}일차</h3><span>${dayLabel(s)} ${hh(kstParts(s).h)}시 ~ ${dayLabel(e)} ${hh(kstParts(e).h)}시</span></div>
    <div class="chart">${[...Array(24)].map((_, k) => { const i = day * 24 + k, sl = g.slots?.[i] || {}, t = tot(i); return `<button type="button" class="${i === sel ? "on" : ""}" data-act="asel" data-i="${i}" aria-label="${lbl(i)} 총 ${t}명 직접 ${sl.d || 0}명 파일럿 ${sl.p || 0}명"><span class="v">${t}</span><span class="col"><i class="p" style="height:${(sl.p || 0) / scale * 100}%"></i><i class="d" style="height:${(sl.d || 0) / scale * 100}%"></i></span><span class="x">${hh(kstParts(slotTime(c, i)).h)}</span></button>`; }).join("")}</div>
    ${sel != null ? `<div class="note" style="margin-top:12px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><b>${lbl(sel)}</b><span>직접 <b class="mint-t">${g.slots?.[sel]?.d || 0}명</b> · 파일럿 <b class="gold-t">${g.slots?.[sel]?.p || 0}명</b> · 총 <b>${tot(sel)}명</b></span></div>` : ""}</section>`; }).join("")}
  <p class="sub" style="text-align:center">마지막 응답 변경 ${stamp(g.at)} · 개인별 시간은 공개되지 않습니다.</p>
  ${c.open === false ? "" : `<div style="text-align:center"><a class="btn" href="#attend">내 시간 입력하기 ${ic("chev").replace("<svg", '<svg style="width:16px;height:16px"')}</a></div>`}`;
}
ACTS.asel = el => { UI.asel = Number(el.dataset.i); rerender(); };
ACTS.arefresh = () => { rerender(); toast("최신 현황이에요"); };
ACTS.ashare = () => copyText(location.origin + location.pathname + "#attend-chart", "현황 링크를 복사했어요");

// ================= KvK 기록 제출 =================
const FIELDS = [["power", "전투력", "총독 프로필"], ["kp", "처치 점수 (누적 KP)", "총독 프로필 > 상세 정보"], ["t5", "T5 처치 수", "처치 데이터 (누적)"], ["t4", "T4 처치 수", "처치 데이터 (누적)"], ["dead", "전사", "상세 정보 > 전사 (누적)"], ["merit", "시즌 공훈", "KvK 공훈 화면"]];
VIEWS.submit = {
  lite: true,
  hero() { return { kicker: `KINGDOM ${KD} · KVK`, title: "KvK 기록 제출", stats: [], extra: `<p style="margin:-6px 0 0;color:var(--ink2)">게임 화면의 숫자를 그대로 넣어 주세요. 관리자가 확인한 뒤 대시보드에 반영돼요.</p>` }; },
  render() {
    const mine = Object.values(S.reports).filter(r => r.uid === A.uid);
    const st = m => { const r = mine.find(x => x.gid === m.gid); return r ? [r.status === "approved" ? "반영됨" : r.status === "rejected" ? "반려됨 · 다시 제출" : "검토 대기", r.status !== "rejected"] : ["기록 입력", false]; };
    const top = `<div class="bar"><a class="btn ghost sm" href="#contrib">${ic("chev").replace("<svg", '<svg style="transform:rotate(180deg);width:16px;height:16px"')} KvK 기여도</a></div>`;
    if (!UI.sub) return top + profileGrid(st, "subPick", "로그인 없이 제출해요. 같은 기기와 브라우저에서 내 제출 상태를 볼 수 있어요.");
    const m = byId(UI.sub) || { name: UI.sub }, prev = mine.find(r => r.gid === UI.sub) || {};
    return `${top}<div class="bar"><div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b style="font-size:17px">${esc(m.name)}</b><div class="sub num">#${esc(UI.sub)}</div></div></div><button class="btn" data-act="subBack" type="button">프로필 변경</button></div>
    <form id="sf" class="card card-b"><div class="fgrid">${FIELDS.map(([k, l, h]) => `<label class="f">${l}<input class="in num" id="s_${k}" inputmode="numeric" placeholder="${esc(h)}" value="${isNum(prev[k]) ? prev[k] : ""}"><span style="font-size:12px">${esc(h)}</span></label>`).join("")}</div>
      <label class="f" style="margin-top:12px">메모 (선택)<input class="in" id="s_note" maxlength="120" value="${esc(prev.note || "")}" placeholder="예: 부캐 포함 아님"></label>
      <p class="note" style="margin:14px 0 0">처치 수·전사·처치 점수는 계정 누적값을 그대로 넣으면 돼요. KvK 첫 기록과 비교해서 이번 KvK 증가분을 자동으로 계산해요.</p>
      <div class="dlg-f"><button class="btn gold" type="submit">${ic("upload").replace("<svg", '<svg style="width:16px;height:16px"')} 제출하기</button></div></form>`;
  },
  after() {
    bindPq();
    const f = $("#sf"); if (!f) return;
    f.onsubmit = async e => {
      e.preventDefault();
      const v = {}; for (const [k] of FIELDS) v[k] = toInt($("#s_" + k).value);
      if (!Object.values(v).some(isNum)) return toast("숫자를 하나 이상 넣어 주세요");
      try { await A.store.set("reports", `${A.uid}_${UI.sub}`, { uid: A.uid, gid: UI.sub, ...v, note: $("#s_note").value.trim(), status: "pending", at: now() }, false); UI.sub = null; toast("제출했어요. 관리자 확인 후 반영돼요."); rerender(); }
      catch (err) { console.error(err); toast("제출하지 못했어요. 잠시 후 다시 해 주세요."); }
    };
  },
};
ACTS.subPick = el => { UI.sub = el.dataset.gid; rerender(); window.scrollTo(0, 0); };
ACTS.subBack = () => { UI.sub = null; rerender(); };

// ================= 오시리스 참여 응답 =================
VIEWS["osiris-vote"] = {
  lite: true,
  hero() { const o = S.meta.osiris || {}; return { kicker: `KINGDOM ${KD} · 오시리스`, title: o.title || "오시리스 참여 응답", stats: [], extra: `<p style="margin:-6px 0 0;color:var(--ink2)">참여할 수 있는 시간을 모두 골라 주세요.</p>` }; },
  render() {
    const o = S.meta.osiris || {}, g = S.meta.osirisAgg || {}, same = g.rid === o.rid;
    const top = `<div class="bar"><a class="btn ghost sm" href="#osiris">${ic("chev").replace("<svg", '<svg style="transform:rotate(180deg);width:16px;height:16px"')} 오시리스</a>${ring(same ? g.n || 0 : 0, activeM().length)}</div>`;
    if (!o.open) return top + `<div class="card card-b empty">지금 열린 회차가 없어요.</div>`;
    if (!UI.ov) return top + profileGrid(m => same && g.gids?.[m.gid] ? ["응답 완료", true] : ["시간 고르기", false], "ovPick", "로그인 없이 응답해요. 수정할 때도 같은 기기와 브라우저를 사용해 주세요.");
    const m = byId(UI.ov.gid) || { name: UI.ov.gid };
    return `${top}<div class="bar"><div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b style="font-size:17px">${esc(m.name)}</b><div class="sub num">#${esc(UI.ov.gid)}</div></div></div><button class="btn" data-act="ovBack" type="button">프로필 변경</button></div>
    <section class="card card-b">${(o.candidates || []).map((c, i) => `<label class="check" style="border-top:1px solid var(--line);padding:10px 0;font-size:16px"><input type="checkbox" class="ovc" value="${i}" ${UI.ov.picks.includes(i) ? "checked" : ""}> ${esc(fmtKST(c, { month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }))} (KST)</label>`).join("") || `<p class="sub">후보 시간이 없어요.</p>`}</section>
    <div class="sticky-sub"><span class="sub">개인별 응답은 공개되지 않아요.</span><button class="btn gold" id="ovSubmit" type="button">응답 제출</button></div>`;
  },
  after() {
    bindPq();
    const b = $("#ovSubmit"); if (!b) return;
    document.querySelectorAll(".ovc").forEach(x => x.onchange = () => { const i = Number(x.value); UI.ov.picks = x.checked ? [...new Set([...UI.ov.picks, i])] : UI.ov.picks.filter(p => p !== i); });
    b.onclick = async () => { b.disabled = true; const o = S.meta.osiris || {};
      try { await A.store.submitOsiris({ rid: o.rid, gid: UI.ov.gid, picks: UI.ov.picks.sort((a, b) => a - b), at: now() }); UI.ov = null; toast("응답을 제출했어요"); location.hash = "#osiris"; }
      catch (e) { console.error(e); toast("제출하지 못했어요"); b.disabled = false; } };
  },
};
ACTS.ovPick = el => { const o = S.meta.osiris || {}, mine = S.osirisVotes[A.uid]; const same = mine && mine.rid === o.rid && mine.gid === el.dataset.gid; UI.ov = { gid: el.dataset.gid, picks: same ? [...mine.picks] : [] }; rerender(); };
ACTS.ovBack = () => { UI.ov = null; rerender(); };
