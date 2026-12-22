// 탭 화면: 멤버 명단, 역할 배정, 전쟁 준비, 깃발조, 공수성, 스웜조, 농장 관리, 오시리스, KvK 기여도
import { qText, qAttr, qEmpty, qHit, bindSearch, nm, S, UI, A, VIEWS, ACTS, KD, $, esc, nf, sn, signed, isNum, toInt, now, uidGen, av, ic, medal, stamp, fmtKST,
  ROLES, UNITS, LEVEL, settings, mlist, activeM, byId, gain, roleChips, sum, openModal, closeModal, dlgHead, confirmDlg,
  toast, rerender, hashRaw, adminLoginDlg, normName } from "./core.js";

const searchBox = (id, val, ph) => `<label class="search">${ic("search")}<input class="in" id="${id}" type="search" value="${esc(val)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}"></label>`;
const opt = (v, l, cur) => `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}>${esc(l)}</option>`;
const matchQ = (m, q) => !q || String(m.name || "").toLowerCase().includes(q.toLowerCase()) || String(m.gid || "").includes(q);
const byPower = (a, b) => (b.power || 0) - (a.power || 0);
const memberOpts = (cur, empty = "선택 안 함") => opt("", empty, cur) + activeM().sort((a, b) => String(a.name).localeCompare(String(b.name), "ko")).map(m => opt(m.gid, `${m.name} (${m.gid})`, cur)).join("");
const nameOf = gid => byId(gid)?.name || (gid ? `#${gid}` : "—");
const touch = () => ({ updatedAt: now() });
const adminOnly = () => { if (!A.admin) { adminLoginDlg(); return false; } return true; };

// ================= 멤버 상세 / 편집 =================
function memberDlg(gid) {
  const m = S.members[gid]; if (!m) return;
  if (A.admin) return editMemberDlg(gid);
  const st = settings(), farms = Object.values(S.farms).filter(f => f.main === gid).length;
  const rows = [
    ["멤버 ID", `<button class="copy" data-act="copy" data-v="${esc(m.gid)}" type="button" style="color:var(--ink)">${esc(m.gid)} ${ic("copy")}</button>`],
    ["전투력", nf(m.power)], ["누적 KP", nf(m.kp)], ["이번 KvK 증가 KP", signed(gain(m))],
    ["KP 기록", stamp(m.kpAt || st.dataAt)], ["교환비", isNum(m.exchange) ? Number(m.exchange).toFixed(2) + "배" : "—"],
    ["시즌 공훈", nf(m.merit)], ["상태", m.status === "hold" ? "보류" : "활동"], ["역할", (m.roles || []).join(" · ") || "미배정"], ["농장", farms ? farms + "개" : "—"]];
  openModal(`${dlgHead("멤버 정보")}<div style="display:flex;gap:14px;align-items:center">${av(m.name, "lg")}<b style="font-size:17px">${nm(m.name)}</b></div>
    <dl class="dl">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd class="num">${v}</dd></div>`).join("")}</dl>
    <button class="btn" style="width:100%" data-act="adminLogin" type="button">${ic("lock")} 관리자 로그인 후 수정</button>`);
}
ACTS.member = el => memberDlg(el.dataset.gid);
ACTS.adminLogin = () => { closeModal(); adminLoginDlg(); };

function editMemberDlg(gid) {
  const m = gid ? S.members[gid] : { status: "active", roles: [] };
  const n = (k, l) => `<label class="f">${l}<input class="in num" id="m_${k}" inputmode="numeric" value="${isNum(m[k]) ? m[k] : ""}"></label>`;
  openModal(`${dlgHead(gid ? "멤버 수정" : "멤버 추가")}
  <form id="mf" class="fgrid" style="grid-template-columns:1fr 1fr">
    <label class="f">멤버 ID<input class="in" id="m_gid" inputmode="numeric" value="${esc(m.gid || "")}" ${gid ? "readonly" : "required"}></label>
    <label class="f">닉네임<input class="in" id="m_name" value="${esc(m.name || "")}" required></label>
    <label class="f">상태<select class="in" id="m_status">${opt("active", "활동", m.status)}${opt("hold", "보류", m.status)}</select></label>
    ${n("power", "전투력")}
    <div style="grid-column:1/-1"><div class="sub" style="margin-bottom:6px">역할</div><div class="chips">${ROLES.map(r => `<label class="check" style="margin-right:12px"><input type="checkbox" name="role" value="${r}" ${(m.roles || []).includes(r) ? "checked" : ""}>${r}</label>`).join("")}</div></div>
    ${n("kp", "누적 KP")}${n("kpBase", "KvK 시작 KP (기준)")}
    ${n("merit", "시즌 공훈")}<label class="f">교환비 (배)<input class="in num" id="m_exchange" inputmode="decimal" value="${isNum(m.exchange) ? m.exchange : ""}"></label>
    ${n("t5", "T5 처치 (누적)")}${n("t5Base", "T5 처치 기준")}
    ${n("t4", "T4 처치 (누적)")}${n("t4Base", "T4 처치 기준")}
    ${n("dead", "전사 (누적)")}${n("deadBase", "전사 기준")}
  </form>
  <p class="sub">기준 값은 KvK가 시작될 때의 숫자예요. 비워 두면 처음 기록한 값이 기준이 돼요.</p>
  <div class="dlg-f">${gid ? `<button class="btn danger" id="mdel" type="button" style="margin-right:auto">삭제</button>` : ""}<button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="msave" type="button">저장</button></div>`, { wide: true });
  $("#msave").onclick = async () => {
    const id = ($("#m_gid").value || "").replace(/\D/g, "");
    const name = $("#m_name").value.trim();
    if (!id || !name) return toast("멤버 ID와 닉네임을 넣어 주세요");
    if (!gid && S.members[id]) return toast("이미 있는 ID예요");
    const d = { gid: id, name, status: $("#m_status").value, roles: [...document.querySelectorAll("input[name=role]:checked")].map(x => x.value) };
    for (const k of ["power", "kp", "kpBase", "merit", "t4", "t4Base", "t5", "t5Base", "dead", "deadBase"]) d[k] = toInt($("#m_" + k).value);
    const ex = parseFloat($("#m_exchange").value); d.exchange = isNaN(ex) ? null : ex;
    for (const k of ["kp", "t4", "t5", "dead"]) if (d[k + "Base"] === null && d[k] !== null) d[k + "Base"] = d[k];
    if (d.kp !== m.kp) d.kpAt = now();
    await A.store.set("members", id, d); closeModal(); toast("저장했어요");
  };
  if (gid) $("#mdel").onclick = async () => { if (await confirmDlg(`${m.name} 을(를) 명단에서 삭제할까요?\n연결된 농장은 미연결로 바뀌어요.`, "삭제", true)) {
    const ops = [["members", gid, null], ...Object.values(S.farms).filter(f => f.main === gid).map(f => ["farms", f.fid, { main: "" }])];
    await A.store.batch(ops); toast("삭제했어요"); } };
}
ACTS.addMember = () => adminOnly() && editMemberDlg(null);

// ================= 멤버 명단 =================
function listToolbar(withRole = true) {
  const all = mlist(), act = all.filter(m => m.status !== "hold").length;
  return `<div class="bar"><div class="seg" role="tablist">
    <button type="button" class="${UI.tab === "active" ? "on" : ""}" data-act="tab" data-v="active">활동 <span class="cnt">${act}</span></button>
    <button type="button" class="${UI.tab === "hold" ? "on" : ""}" data-act="tab" data-v="hold">보류 <span class="cnt">${all.length - act}</span></button></div>
    <div class="right">${searchBox("q", UI.q, "닉네임 또는 ID 검색")}
    ${withRole ? `<select class="in" id="roleSel" style="width:auto" aria-label="역할 필터">${opt("", "전체 역할", UI.role)}${opt("none", "미배정", UI.role)}${ROLES.map(r => opt(r, r, UI.role)).join("")}</select>` : ""}
    ${A.admin ? `<button class="btn line" data-act="addMember" type="button">${ic("plus")} 멤버 추가</button>` : ""}</div></div>`;
}
ACTS.tab = el => { UI.tab = el.dataset.v; rerender(); };
const listFiltered = () => mlist().filter(m => (UI.tab === "hold" ? m.status === "hold" : m.status !== "hold")
  && (!UI.role || (UI.role === "none" ? !(m.roles || []).length : (m.roles || []).includes(UI.role))));
function bindList() {
  bindSearch("q", "q");
  const r = $("#roleSel"); if (r) r.onchange = () => { UI.role = r.value; rerender(); };
}
const heroMembers = t => () => { const a = activeM(), tp = sum(a, m => m.power), kn = a.filter(m => isNum(m.kp)), tk = sum(kn, m => m.kp);
  return { title: t, stats: [["users", "활동 멤버", a.length, "명"], ["swords", "총 전투력", sn(tp)], ["chart", "평균 전투력", a.length ? sn(tp / a.length) : "—"], "br",
    ["target", "총 킬포인트", kn.length ? sn(tk) : "—"], ["chart", "평균 킬포인트", kn.length ? sn(tk / kn.length) : "—"]] }; };

const SORTS = { exchange: m => m.exchange, power: m => m.power, gain: m => gain(m), kp: m => m.kp, name: m => m.name, gid: m => Number(m.gid), roles: m => (m.roles || []).length };
VIEWS.roster = {
  hero: heroMembers("멤버 명단"),
  render() {
    const h = hashRaw();
    if (h === "exchange" || h === "kp") { UI.sort = h === "kp" ? "gain" : "exchange"; UI.dir = -1; history.replaceState(null, "", "#roster"); }
    const st = settings(), all = mlist(), act = activeM();
    const rows = listFiltered(), f = SORTS[UI.sort] || SORTS.gain;
    const rankBase = [...rows].filter(m => isNum(f(m))).sort((a, b) => (f(b) - f(a)));
    rows.sort((a, b) => { const x = f(a), y = f(b); if (x == null && y == null) return 0; if (x == null || x === "") return 1; if (y == null || y === "") return -1; return (typeof x === "string" ? x.localeCompare(y, "ko") : x - y) * UI.dir; });
    const exN = act.filter(m => isNum(m.exchange)).length;
    const head = (k, l) => `<button type="button" class="${UI.sort === k ? "on" : ""}" data-act="sort" data-k="${k}">${l}${UI.sort === k ? (UI.dir < 0 ? " ↓" : " ↑") : ""}</button>`;
    const rankOf = m => { if (!["exchange", "gain", "power", "kp"].includes(UI.sort) || !isNum(f(m))) return "—"; const i = rankBase.indexOf(m) + 1; return i <= 3 ? medal(i) : i; };
    return `${listToolbar()}
    <section class="kpbox" aria-label="KvK 요약">
      <div class="kprow"><div><strong>이번 KvK 증가 KP</strong><div class="lbl">KvK 첫 기록 대비 · ${stamp(st.baseAt)}</div></div>
        <div><div class="lbl">${esc(KD)} 전체 명단 · ${all.length}계정</div><div class="big num">${signed(sum(all, m => gain(m)))}</div></div>
        <div><div class="lbl">활동 멤버</div><div class="big num">${signed(sum(act, m => gain(m)))}</div></div>
        <button class="btn" data-act="sortSet" data-k="gain" type="button">증가 순위 ${ic("arrowDown")}</button></div>
      ${exN ? `<div class="kprow"><div><strong class="gold-t">교환비</strong> <span class="lbl">${exN}/${act.length}명 · ${stamp(st.exchangeAt)}</span><div class="lbl">탱킹 비율의 역수 · 50%는 2.00배</div></div><div></div><div></div>
        <button class="btn" data-act="sortSet" data-k="exchange" type="button">교환비 순위 ${ic("arrowDown")}</button></div>` : ""}
    </section>
    <section class="mt" aria-label="멤버 목록">
      <div class="mt-h"><span>순위</span>${head("name", "멤버")}${head("gid", "멤버 ID")}<span>${head("exchange", "교환비")}${head("power", "전투력")}</span><span>${head("gain", "증가 KP")}${head("kp", "누적 KP")}</span>${head("roles", "역할")}<span></span></div>
      ${rows.length ? rows.map(m => `<div class="mt-r" ${qAttr(qText(m.name, m.gid), UI.q)} data-act="member" data-gid="${esc(m.gid)}" role="button" tabindex="0">
        <div class="rank num">${rankOf(m)}</div>
        <div class="who">${av(m.name)}<span>${nm(m.name)}</span></div>
        <div class="gid num">${esc(m.gid)}<button class="copy" type="button" data-act="copy" data-v="${esc(m.gid)}" aria-label="${esc(m.gid)} 복사">${ic("copy")}</button></div>
        <div class="two c1 num"><b class="gold-t">${isNum(m.exchange) ? Number(m.exchange).toFixed(2) + "배" : "—"}</b><span>${nf(m.power)}</span></div>
        <div class="two c2 num"><b class="mint-t">${signed(gain(m))}</b><span class="blue-t">${nf(m.kp)}</span></div>
        <div class="chips">${roleChips(m.roles) || `<span class="tag">미배정</span>`}</div>${ic("chev", "chev")}</div>`).join("") + qEmpty(UI.q, rows.map(m => qText(m.name, m.gid)), "조건에 맞는 멤버가 없어요")
        : `<div class="empty">${all.length ? "조건에 맞는 멤버가 없어요" : "아직 명단이 없어요. 관리자가 \"관리 → 데이터 가져오기\"로 넣을 수 있어요."}${!all.length && A.admin ? `<div style="margin-top:12px"><button class="btn gold" data-act="impBuiltin" data-v="apply" type="button">SH2 연맹원 155명 넣기 (12/22 기준)</button></div>` : ""}</div>`}
    </section>
    <div class="foot"><span>${ic("clock").replace("<svg", '<svg style="width:14px;height:14px;vertical-align:-2px"')} 명단 갱신 ${stamp(st.dataAt)}</span>
      <span>전투력 · KP 출처 ${st.sourceUrl ? `<a href="${esc(/^https:\/\//.test(st.sourceUrl) ? st.sourceUrl : "#")}" target="_blank" rel="noopener" class="gold-t">${esc(st.source || "링크")}</a>` : esc(st.source || "관리자 입력")}</span></div>`;
  },
  after() { bindList(); document.querySelectorAll(".mt-r").forEach(r => r.onkeydown = e => { if (e.key === "Enter") memberDlg(r.dataset.gid); }); },
};
ACTS.sort = el => { const k = el.dataset.k; if (UI.sort === k) UI.dir *= -1; else { UI.sort = k; UI.dir = ["name", "gid"].includes(k) ? 1 : -1; } rerender(); };
ACTS.sortSet = el => { UI.sort = el.dataset.k; UI.dir = -1; rerender(); };

// ================= 역할 배정 =================
VIEWS.roles = {
  hero: heroMembers("역할 배정"),
  render() {
    const rows = listFiltered().sort(byPower);
    const groups = ROLES.map(r => [r, rows.filter(m => (m.roles || []).includes(r))]);
    groups.push(["미배정", rows.filter(m => !(m.roles || []).length)]);
    const hasCombat = m => UNITS.some(([u]) => m.combat?.[u]?.atk || m.combat?.[u]?.def);
    return `${listToolbar(false)}${groups.filter(([r, l]) => l.length || r !== "미배정").map(([r, list]) => `<section class="card">
      <div class="card-h"><h2>${ic(r === "임원" ? "crown" : r === "미배정" ? "user" : "flag")}${esc(r)} <span class="cnt-g">${list.length}명</span></h2></div>
      <div class="card-b">${list.length ? `<div class="mgrid">${list.map(m => `<button class="mchip" type="button" data-act="member" data-gid="${esc(m.gid)}">${av(m.name)}<span><b>${nm(m.name)}</b><small class="num">${nf(m.power)}${(r === "집결장" || r === "수성장") && hasCombat(m) ? ` <em>공수성 연동</em>` : ""}${(m.roles || []).filter(x => x !== r).map(x => ` <em>+ ${esc(x)}</em>`).join("")}</small></span></button>`).join("")}</div>` : `<div class="empty">배정된 멤버가 없어요</div>`}</div></section>`).join("")}
      ${A.admin ? `<p class="sub">멤버를 누르면 역할을 바꿀 수 있어요.</p>` : ""}`;
  },
  after: bindList,
};

// ================= 전쟁 준비 =================
const GROUPS = [
  ["tp", "랜덤 TP조", "shuffle", "blue", "랜덤 TP로 요새 드롭 지점 근처에 자리를 잡고 좌표를 공유합니다. 동행 농장이 있으면 함께 이동합니다."],
  ["field", "필드조", "swords", "red", "요새 주변에서 적 부대를 견제하고 아군이 이동할 길을 확보합니다. 건설에 참여하지 않고 필드에 집중합니다."],
  ["flagBuild", "깃발 건설조", "flag", "gold", "지정된 순서대로 깃발에 건설 부대를 보냅니다. 완공되면 다음 깃발로 이동합니다."],
  ["flagGuard", "깃발 호위조", "shield", "mint", "건설 중인 깃발 주변을 지키고, 건설 부대를 공격하는 적을 차단합니다. 다음 깃발까지 건설조와 함께 이동합니다."]];
const withFarms = gid => Object.values(S.farms).filter(f => f.main === gid && f.with).length;
VIEWS.war = {
  hero() {
    const a = activeM(), done = a.filter(m => m.war).length;
    return { title: "전쟁 준비", stats: [["users", "배정 완료", done, "명"], ["user", "미배정", a.length - done, "명"], ["wheat", "동행 농장", Object.values(S.farms).filter(f => f.with && S.members[f.main]?.war === "tp").length, "개"]] };
  },
  render() {
    const a = activeM().sort(byPower), w = S.meta.war || {};
    const chip = (m, g) => `<button class="mchip${A.admin ? "" : " static"}" type="button" ${A.admin ? `data-act="warSet" data-gid="${esc(m.gid)}"` : "tabindex=\"-1\""}>${av(m.name, "sm")}<span><b>${nm(m.name)}</b><small class="num">${g === "tp" ? (withFarms(m.gid) ? `농장 ${withFarms(m.gid)}개 동행` : "단독 이동") : sn(m.power)}</small></span></button>`;
    const un = a.filter(m => !m.war);
    return `<nav class="qlinks" aria-label="바로가기">
      <a href="#prep">${ic("wheat")} KvK 사전 조사 (자원·가속)</a><a href="#attend">${ic("clock")} 참전 시간 조사</a><a href="#attend-chart">${ic("chart")} 시간별 인원 보기</a>
      <a href="#kp">${ic("swords")} 증가 KP 순위</a><a href="#exchange">교환비 순위 ${ic("chev")}</a></nav>
    <h2 class="h2">요새 드롭</h2>
    <div class="grid2">${GROUPS.map(([k, l, i, c, d]) => { const list = a.filter(m => m.war === k); return `<article class="card gcard">
      <div class="card-b"><div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><span class="group-ic ${c}-t">${ic(i)}</span><h3 style="margin:0;font-size:17px">${l}</h3><span class="${c}-t" style="font-weight:800">${list.length}명</span></div>
      <p>${d}</p><div class="list">${list.length ? `<div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr))">${list.map(m => chip(m, k)).join("")}</div>` : `<div class="sub">배정된 멤버가 없습니다.</div>`}</div></div></article>`; }).join("")}</div>
    <section class="card"><div class="card-h"><h2>${ic("user")}미배정 <span class="cnt-g">${un.length}명</span></h2></div>
      <div class="card-b">${un.length ? `<div class="mgrid">${un.map(m => chip(m)).join("")}</div>` : `<div class="sub">모두 배정됐어요.</div>`}</div></section>
    <div class="foot"><span>작전 수정 ${stamp(w.updatedAt)}</span>${A.admin ? `<span>멤버를 누르면 조를 바꿀 수 있어요. 동행 농장은 농장 관리에서 표시해요.</span>` : ""}</div>`;
  },
};
ACTS.warSet = el => {
  const m = byId(el.dataset.gid); if (!m) return;
  openModal(`${dlgHead(m.name + " · 조 배정")}<div class="opanel">${[["", "미배정"], ...GROUPS.map(g => [g[0], g[1]])].map(([k, l]) => `<button class="btn ${m.war === k || (!m.war && !k) ? "line" : ""}" type="button" data-k="${k}">${l}</button>`).join("")}</div>`);
  document.querySelectorAll(".opanel button").forEach(b => b.onclick = async () => {
    await A.store.batch([["members", m.gid, { war: b.dataset.k || null }], ["meta", "war", touch()]]); closeModal(); toast("배정했어요");
  });
};

// ================= 깃발조 =================
const flagList = () => Object.entries(S.flags).map(([id, f]) => ({ id, ...f })).sort((a, b) => (a.order || 0) - (b.order || 0));
const entryTotal = e => ((e.main || 0) + (e.alt || 0)) * (e.per || 0);
const flagTotal = f => sum(f.entries || [], entryTotal);
VIEWS.flags = {
  hero() {
    const fl = flagList();
    return { title: "깃발조", stats: [["flag", "깃발", fl.length, "개"], ["check", "편성 완료", fl.filter(f => f.target && flagTotal(f) >= f.target).length, "개"], ["users", "현재 부대", sum(fl, f => sum(f.entries || [], e => (e.main || 0) + (e.alt || 0))), "부대"]] };
  },
  render() {
    const fl = flagList();
    if (!fl.length) return `<div class="card card-b empty">아직 깃발 편성이 없어요.${A.admin ? `<div style="margin-top:12px"><button class="btn line" data-act="flagEdit" type="button">${ic("plus")} 깃발 추가</button></div>` : ""}</div>`;
    if (!UI.flag || !S.flags[UI.flag]) UI.flag = fl[0].id;
    const f = fl.find(x => x.id === UI.flag), tot = flagTotal(f), pct = f.target ? Math.min(100, tot / f.target * 100) : 0, done = f.target && tot >= f.target;
    const es = f.entries || [];
    return `<div class="bar"><div class="right" style="gap:8px">${fl.map(x => `<button class="btn ${x.id === UI.flag ? "line" : ""}" type="button" data-act="flagPick" data-id="${esc(x.id)}">${x.target && flagTotal(x) >= x.target ? ic("check") : ic("flag")} ${esc(x.name)}</button>`).join("")}</div>
      ${A.admin ? `<div class="right"><button class="btn" data-act="flagEdit" type="button">${ic("plus")} 깃발 추가</button></div>` : ""}</div>
    <section class="card"><div class="card-b">
      <div class="bar"><h2 style="margin:0;font-size:20px">${esc(f.name)}</h2><div class="right">${done ? `<span class="tag mint">${ic("check").replace("<svg", '<svg style="width:13px;height:13px;vertical-align:-2px"')} 편성 완료</span>` : `<span class="tag gold">편성 중</span>`}${A.admin ? `<button class="btn sm" data-act="flagEdit" data-id="${esc(f.id)}" type="button">깃발 수정</button>` : ""}</div></div>
      <div style="margin:12px 0 8px"><b style="font-size:30px" class="num">${nf(tot)}</b> <span class="mute-t num">/ ${nf(f.target)}명</span></div>
      <div class="progress${done ? "" : " gold"}" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="깃발 병력"><i style="width:${pct}%"></i></div>
      <div class="sub" style="margin-top:10px">담당자 <b style="color:var(--ink)">${es.length}명</b> · 주캐 <b style="color:var(--ink)">${sum(es, e => e.main)}부대</b> · 부캐 <b style="color:var(--ink)">${sum(es, e => e.alt)}부대</b></div>
      <div class="bar" style="margin-top:20px;border-top:1px solid var(--line);padding-top:16px"><h3 style="margin:0">부대 편성</h3>${A.admin ? `<button class="btn sm line" data-act="entryEdit" data-i="-1" type="button">${ic("plus")} 편성 추가</button>` : ""}</div>
      <div style="margin-top:12px">${es.length ? es.map((e, i) => { const m = byId(e.gid) || { name: nameOf(e.gid) };
        const boxes = [...Array(e.main || 0)].map((_, k) => ["주캐", `주캐 ${k + 1}`]).concat([...Array(e.alt || 0)].map((_, k) => ["부캐", `부캐 ${k + 1}`]));
        return `<div class="entry"><div class="entry-h"><div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b>${nm(m.name)}</b><div class="sub">${e.main ? `주캐 ${e.main}개` : ""}${e.main && e.alt ? " · " : ""}${e.alt ? `부캐 ${e.alt}개` : ""}${!e.main && e.alt ? " · 부캐만 출전" : ""}</div></div></div>
          <div style="display:flex;gap:8px;align-items:center"><b class="gold-t num">${nf(entryTotal(e))}명</b>${A.admin ? `<button class="btn sm" data-act="entryEdit" data-i="${i}" type="button">수정</button>` : ""}</div></div>
          <div class="troop">${boxes.map(([t, l]) => `<div><span>${t}</span>${l}<b class="num" style="margin-left:auto">${nf(e.per)}명</b></div>`).join("")}</div></div>`; }).join("") : `<div class="sub">편성된 부대가 없어요.</div>`}</div>
    </div></section><div class="foot"><span>깃발조 수정 ${stamp(f.updatedAt)}</span></div>`;
  },
};
ACTS.flagPick = el => { UI.flag = el.dataset.id; rerender(); };
ACTS.flagEdit = el => {
  if (!adminOnly()) return;
  const id = el.dataset.id, f = id ? S.flags[id] : { name: `${flagList().length + 1}번 깃발`, target: 2000000 };
  openModal(`${dlgHead(id ? "깃발 수정" : "깃발 추가")}<div class="fgrid"><label class="f">이름<input class="in" id="fl_n" value="${esc(f.name)}"></label><label class="f">목표 병력<input class="in num" id="fl_t" inputmode="numeric" value="${f.target || ""}"></label><label class="f">순서<input class="in num" id="fl_o" inputmode="numeric" value="${f.order ?? flagList().length + 1}"></label></div>
    <div class="dlg-f">${id ? `<button class="btn danger" id="fl_del" type="button" style="margin-right:auto">삭제</button>` : ""}<button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="fl_s" type="button">저장</button></div>`);
  $("#fl_s").onclick = async () => { const nid = id || uidGen(); await A.store.set("flags", nid, { name: $("#fl_n").value.trim() || "깃발", target: toInt($("#fl_t").value) || 0, order: toInt($("#fl_o").value) || 0, entries: f.entries || [], ...touch() }); UI.flag = nid; closeModal(); toast("저장했어요"); };
  if (id) $("#fl_del").onclick = async () => { if (await confirmDlg(`${f.name} 을(를) 삭제할까요?`, "삭제", true)) { await A.store.del("flags", id); UI.flag = null; } };
};
ACTS.entryEdit = el => {
  const f = S.flags[UI.flag]; if (!f) return; const i = Number(el.dataset.i), es = [...(f.entries || [])];
  const e = i >= 0 ? es[i] : { gid: "", main: 0, alt: 1, per: 200000 };
  openModal(`${dlgHead(i >= 0 ? "편성 수정" : "편성 추가")}<div class="fgrid"><label class="f" style="grid-column:1/-1">멤버<select class="in" id="en_g">${memberOpts(e.gid, "멤버 선택")}</select></label>
    <label class="f">주캐 부대 수<input class="in num" id="en_m" inputmode="numeric" value="${e.main || 0}"></label><label class="f">부캐 부대 수<input class="in num" id="en_a" inputmode="numeric" value="${e.alt || 0}"></label><label class="f">부대당 병력<input class="in num" id="en_p" inputmode="numeric" value="${e.per || 0}"></label></div>
    <div class="dlg-f">${i >= 0 ? `<button class="btn danger" id="en_del" type="button" style="margin-right:auto">빼기</button>` : ""}<button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="en_s" type="button">저장</button></div>`);
  $("#en_s").onclick = async () => { const g = $("#en_g").value; if (!g) return toast("멤버를 골라 주세요");
    const ne = { gid: g, main: toInt($("#en_m").value) || 0, alt: toInt($("#en_a").value) || 0, per: toInt($("#en_p").value) || 0 };
    if (i >= 0) es[i] = ne; else es.push(ne); await A.store.set("flags", UI.flag, { entries: es, ...touch() }); closeModal(); };
  if (i >= 0) $("#en_del").onclick = async () => { es.splice(i, 1); await A.store.set("flags", UI.flag, { entries: es, ...touch() }); closeModal(); };
};

// ================= 공수성 =================
const lv = (m, u, s) => m.combat?.[u]?.[s] || "";
const isCandidate = m => (m.roles || []).some(r => r === "집결장" || r === "수성장") || UNITS.some(([u]) => lv(m, u, "atk") || lv(m, u, "def"));
const assigned = m => UNITS.flatMap(([u, ul]) => [["atk", "공성"], ["def", "수성"]].filter(([s]) => ["main", "sub"].includes(lv(m, u, s))).map(([s, sl]) => [`${ul} ${sl} ${LEVEL[lv(m, u, s)]}`, lv(m, u, s)]));
VIEWS.combat = {
  hero() { const c = activeM().filter(isCandidate); return { title: "공수성", stats: [["users", "후보", c.length, "명"], ["check", "병종 확인", c.filter(m => UNITS.some(([u]) => lv(m, u, "atk") || lv(m, u, "def"))).length, "명"], ["crown", "배정 인원", c.filter(m => assigned(m).length).length, "명"]] }; },
  render() {
    const c = activeM().filter(isCandidate).sort(byPower);
    const col = (u, ul, icn) => `<article class="unitcol"><h3 class="u-${u}">${ic(icn)} ${ul}</h3>${[["atk", "공성", "swords"], ["def", "수성", "shield"]].map(([s, sl, si]) => {
      const pick = l => c.filter(m => lv(m, u, s) === l);
      const okN = c.filter(m => lv(m, u, s)).length;
      return `<div class="usec"><div class="t"><span>${ic(si).replace("<svg", '<svg style="width:14px;height:14px;vertical-align:-2px"')} ${sl}</span><span>가능 ${okN}명</span></div>
        ${[["main", "메인", "red"], ["sub", "서브", "blue"]].map(([l, ll, cl]) => { const p = pick(l); return `<div class="slot"><span class="tag ${cl}">${ll} ${p.length || ""}</span><div>${p.length ? p.map(m => `<div style="display:flex;gap:8px;align-items:center;margin-bottom:4px">${av(m.name, "sm")}${nm(m.name)}</div>`).join("") : `<span class="mute-t">미배정</span>`}</div></div>`; }).join("")}</div>`; }).join("")}</article>`;
    let list = [...c]; const cqt = m => qText(m.name, m.gid, m.commanders);
    if (UI.combatUnit === "lead") list = list.filter(m => m.leadership);
    else if (UI.combatUnit) list = list.filter(m => lv(m, UI.combatUnit, "atk") || lv(m, UI.combatUnit, "def"));
    if (UI.combatRole === "atk" || UI.combatRole === "def") list = list.filter(m => UNITS.some(([u]) => ["main", "sub"].includes(lv(m, u, UI.combatRole))));
    if (UI.combatRole === "wait") list = list.filter(m => !UNITS.some(([u]) => lv(m, u, "atk") || lv(m, u, "def")));
    const cell = (m, u, s) => { const l = lv(m, u, s); return `<div class="cell ${l}" title="${UNITS.find(x => x[0] === u)[1]} ${s === "atk" ? "공성" : "수성"} ${l ? LEVEL[l] : "미확인"}">${l ? LEVEL[l] : "—"}</div>`; };
    return `<div class="bar"><div><h2 class="h2" style="margin:0">병종별 공수성장</h2></div><span class="sub">공성·수성별 메인 및 서브</span></div>
    <div class="grid3">${col("cav", "기마", "horse")}${col("inf", "보병", "sword")}${col("arc", "궁병", "bow")}</div>
    <div class="bar" style="margin-top:10px"><h2 class="h2" style="margin:0">공수성 멤버 <span class="gold-t">${c.length}</span></h2>
      <div class="right">${searchBox("cq", UI.combatQ, "닉네임 · ID · 사령관 검색")}
      <select class="in" id="cu" style="width:auto" aria-label="병종">${opt("", "전체 병종", UI.combatUnit)}${UNITS.map(([u, l]) => opt(u, l, UI.combatUnit)).join("")}${opt("lead", "리더십", UI.combatUnit)}</select>
      <select class="in" id="cr" style="width:auto" aria-label="역할">${opt("", "전체 역할", UI.combatRole)}${opt("atk", "공성", UI.combatRole)}${opt("def", "수성", UI.combatRole)}${opt("wait", "확인 대기", UI.combatRole)}</select></div></div>
    ${list.length ? `<div class="grid3">${list.map(m => { const as = assigned(m), cm = String(m.commanders || "").split(/[,\n]/).map(x => x.trim()).filter(Boolean);
      return `<article class="ccard${A.admin ? " click" : ""}" ${qAttr(cqt(m), UI.combatQ)} ${A.admin ? `data-act="combatEdit" data-gid="${esc(m.gid)}" role="button" tabindex="0"` : ""}>
      <div style="display:flex;gap:12px;align-items:center">${av(m.name)}<div><b>${nm(m.name)}</b><div class="sub num">${sn(m.power)} · ${esc(m.gid)}</div></div></div>
      <div class="chips" style="margin-top:10px">${as.length ? as.map(([t, l]) => `<span class="tag ${l === "main" ? "red" : "blue"}">${t}</span>`).join("") : `<span class="tag">확인 대기</span>`}${m.leadership ? `<span class="tag gold">리더십</span>` : ""}</div>
      <div class="matrix"><span></span>${UNITS.map(([, l]) => `<span class="hd">${l}</span>`).join("")}<span class="rl">공성</span>${UNITS.map(([u]) => cell(m, u, "atk")).join("")}<span class="rl">수성</span>${UNITS.map(([u]) => cell(m, u, "def")).join("")}</div>
      ${cm.length ? `<div class="cmds"><h4><span>사령관</span><span>${cm.length}명</span></h4><div class="chips">${cm.map(x => `<span class="tag">${esc(x)}</span>`).join("")}</div></div>` : `<div class="note" style="text-align:center">사령관 조사 대기</div>`}
      </article>`; }).join("")}</div>${qEmpty(UI.combatQ, list.map(cqt), "조건에 맞는 멤버가 없어요", "card card-b empty")}` : `<div class="card card-b empty">${c.length ? "조건에 맞는 멤버가 없어요" : "역할 배정에서 집결장·수성장을 정하면 여기에 후보로 나와요."}</div>`}
    <div class="foot"><span>— 는 미확인 항목입니다.</span>${A.admin ? "<span>카드를 누르면 병종과 사령관을 입력할 수 있어요.</span>" : ""}</div>`;
  },
  after() {
    bindSearch("cq", "combatQ");
    $("#cu").onchange = e => { UI.combatUnit = e.target.value; rerender(); };
    $("#cr").onchange = e => { UI.combatRole = e.target.value; rerender(); };
  },
};
ACTS.combatEdit = el => {
  const m = byId(el.dataset.gid); if (!m || !adminOnly()) return;
  const sel = (u, s) => `<select class="in" id="cb_${u}_${s}">${opt("", "—", lv(m, u, s))}${opt("ok", "가능", lv(m, u, s))}${opt("sub", "서브", lv(m, u, s))}${opt("main", "메인", lv(m, u, s))}</select>`;
  openModal(`${dlgHead(m.name + " · 공수성")}<div class="sel-matrix"><span></span>${UNITS.map(([, l]) => `<b style="text-align:center;font-size:13px">${l}</b>`).join("")}<b style="font-size:13px">공성</b>${UNITS.map(([u]) => sel(u, "atk")).join("")}<b style="font-size:13px">수성</b>${UNITS.map(([u]) => sel(u, "def")).join("")}</div>
    <label class="check" style="margin-top:12px"><input type="checkbox" id="cb_lead" ${m.leadership ? "checked" : ""}> 리더십 사령관 운용 가능</label>
    <label class="f" style="margin-top:12px">사령관 (쉼표로 구분, 각성한 사령관 등)<textarea class="in" id="cb_cmd" style="min-height:80px;font-family:inherit;font-size:15px">${esc(m.commanders || "")}</textarea></label>
    <div class="dlg-f"><button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="cb_s" type="button">저장</button></div>`, { wide: true });
  $("#cb_s").onclick = async () => {
    const combat = {}; for (const [u] of UNITS) combat[u] = { atk: $(`#cb_${u}_atk`).value || null, def: $(`#cb_${u}_def`).value || null };
    await A.store.set("members", m.gid, { combat, leadership: $("#cb_lead").checked, commanders: $("#cb_cmd").value.trim() }); closeModal(); toast("저장했어요");
  };
};

// ================= 스웜조 =================
VIEWS.swarm = {
  hero() { const st = settings(), el = activeM().filter(m => (m.power || 0) >= st.swarmMin), on = activeM().filter(m => m.swarm > 0);
    return { title: "스웜조", stats: [["users", "대상", el.length, "명"], ["flag", "출전", on.length, "명"], ["swords", "전용 부대", sum(on, m => m.swarm), "부대"]] }; },
  render() {
    const st = settings(), sw = S.meta.swarm || {};
    const on = activeM().filter(m => m.swarm > 0).sort(byPower), wait = activeM().filter(m => !(m.swarm > 0) && (m.power || 0) >= st.swarmMin).sort(byPower);
    const card = (m, t) => `<button class="mchip${A.admin ? "" : " static"}" style="background:var(--panel);border:1px solid var(--line);padding:12px" type="button" ${A.admin ? `data-act="swarmSet" data-gid="${esc(m.gid)}"` : "tabindex=\"-1\""}>${av(m.name)}<span><b>${nm(m.name)}</b><small class="num">${sn(m.power)} · ${esc(m.gid)}${t ? ` <em>· 전용 ${m.swarm}부대</em>` : ""}</small></span></button>`;
    return `<section class="card"><div class="card-b"><div class="bar"><h2 style="margin:0;font-size:19px;display:flex;gap:8px;align-items:center">${ic("flag").replace("<svg", '<svg style="width:18px;height:18px;color:var(--gold)"')} ${sw.target ? `공격할 깃발 · ${esc(sw.target)}` : "공격할 깃발 미지정"}</h2>${A.admin ? `<button class="btn sm" data-act="swarmCfg" type="button">설정</button>` : ""}</div><p class="sub" style="margin:6px 0 0">지정된 깃발을 스웜 전용 부대로 동시에 공격합니다.</p></div></section>
    <details class="box"><summary>${ic("swords").replace("<svg", '<svg style="width:18px;height:18px;color:var(--gold)"')} 스웜 사령관 조합 <span class="sub">${sw.noteAt ? fmtKST(sw.noteAt, { month: "numeric", day: "numeric" }) : ""}</span></summary><div class="card-b">${sw.note ? esc(sw.note) : "아직 정한 조합이 없어요."}</div></details>
    <div class="bar"><h2 class="h2" style="margin:0">출전 명단 <span class="gold-t">${on.length}명</span></h2><span class="sub">전용 부대 ${sum(on, m => m.swarm)}개</span></div>
    ${on.length ? `<div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${on.map(m => card(m, 1)).join("")}</div>` : `<div class="card card-b sub">아직 출전 부대가 없습니다.</div>`}
    <div class="bar"><h2 class="h2" style="margin:0">편성 대기 <span class="gold-t">${wait.length}명</span></h2><span class="sub">활동 멤버 · 전투력 ${sn(st.swarmMin)} 이상</span></div>
    ${wait.length ? `<div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))">${wait.map(m => card(m)).join("")}</div>` : `<div class="card card-b sub">대상 멤버가 없어요.</div>`}`;
  },
};
ACTS.swarmCfg = () => {
  const sw = S.meta.swarm || {}, st = settings();
  openModal(`${dlgHead("스웜조 설정")}<div class="fgrid" style="grid-template-columns:1fr"><label class="f">공격할 깃발<input class="in" id="sw_t" value="${esc(sw.target || "")}" placeholder="예: 적 3번 깃발"></label>
    <label class="f">대상 최소 전투력<input class="in num" id="sw_min" inputmode="numeric" value="${st.swarmMin}"></label>
    <label class="f">스웜 사령관 조합 메모<textarea class="in" id="sw_n" style="font-family:inherit;font-size:15px">${esc(sw.note || "")}</textarea></label></div>
    <div class="dlg-f"><button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="sw_s" type="button">저장</button></div>`);
  $("#sw_s").onclick = async () => { const n = $("#sw_n").value.trim();
    await A.store.batch([["meta", "swarm", { target: $("#sw_t").value.trim(), note: n, ...(n !== (sw.note || "") ? { noteAt: now() } : {}) }], ["meta", "settings", { swarmMin: toInt($("#sw_min").value) || 0 }]]); closeModal(); };
};
ACTS.swarmSet = el => {
  const m = byId(el.dataset.gid); if (!m) return;
  openModal(`${dlgHead(m.name + " · 스웜 출전")}<label class="f">스웜 전용 부대 수 (0이면 대기)<input class="in num" id="sw_c" inputmode="numeric" value="${m.swarm || 0}"></label><div class="dlg-f"><button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="sw_ok" type="button">저장</button></div>`);
  $("#sw_ok").onclick = async () => { await A.store.set("members", m.gid, { swarm: toInt($("#sw_c").value) || 0 }); closeModal(); };
};

// ================= 농장 관리 =================
export const STAY = { "": "미확인", ok: "정상", illegal: "불법체류자" }, PASS = { "": "미확인", yes: "발급", no: "미발급" }, MATCH = { "": "미확인", yes: "매칭 완료", no: "미매칭" };
VIEWS.farms = {
  hero() { const f = Object.values(S.farms), l = f.filter(x => x.main && S.members[x.main]).length; return { title: "농장 관리", stats: [["wheat", "전체 농장", f.length, "개"], ["link", "메인 연결", l, "개"], ["user", "미연결", f.length - l, "개"]] }; },
  render() {
    const st = settings(), all = Object.values(S.farms), linked = f => f.main && S.members[f.main];
    const fqt = f => qText(f.name, f.fid, f.main ? nameOf(f.main) : "");
    let list = all.filter(f => (UI.farmStay === "" || (f.stay || "") === UI.farmStay.replace("_", "")) && (UI.farmPass === "" || (f.pass || "") === UI.farmPass.replace("_", "")) && (UI.farmMatch === "" || (f.match || "") === UI.farmMatch.replace("_", "")));
    if (UI.farmMain === "none") list = list.filter(f => !linked(f)); else if (UI.farmMain === "linked") list = list.filter(linked); else if (UI.farmMain) list = list.filter(f => f.main === UI.farmMain);
    const groups = {}; for (const f of list) (groups[linked(f) ? f.main : "_"] = groups[linked(f) ? f.main : "_"] || []).push(f);
    const keys = Object.keys(groups).filter(k => k !== "_").sort((a, b) => String(nameOf(a)).localeCompare(String(nameOf(b)), "ko"));
    if (groups._) keys.push("_");
    const cnt = gid => all.filter(f => f.main === gid).length;
    const mains = mlist().sort((a, b) => String(a.name).localeCompare(String(b.name), "ko"));
    const status = (lbl, map, v) => `<div><span>${lbl}</span>${esc(map[v || ""])}</div>`;
    const row = f => `<div class="frow${A.admin ? " click" : ""}" ${qAttr(fqt(f), UI.farmQ)} ${A.admin ? `data-act="farmEdit" data-id="${esc(f.fid)}" role="button" tabindex="0"` : ""}><div><b>${nm(f.name)}</b><div class="sub num">${esc(f.fid)}${f.auto ? ` <em class="gold-t" style="font-style:normal">자동 연결</em>` : ""}${f.with ? ` <span class="tag mint">동행</span>` : ""}</div></div><div class="num">${nf(f.power)}</div>
      <div class="st">${status("체류 상태", STAY, f.stay)}${status("휴가증", PASS, f.pass)}${status("매칭", MATCH, f.match)}</div></div>`;
    const sel = (id, lab, map, cur) => `<select class="in" id="${id}" style="width:auto" aria-label="${lab}">${opt("", lab, cur)}${Object.entries(map).map(([k, l]) => opt(k || "_", l, cur)).join("")}</select>`;
    return `<div class="bar"><span class="sub">전투력 ${sn(st.farmMin)} 이상 · 닉네임 자동 연결 ${all.filter(f => f.auto).length}개</span><span class="sub">갱신 ${stamp(st.farmAt)}</span></div>
    <div class="bar"><div class="right">${searchBox("fq", UI.farmQ, "농장 또는 메인 검색")}
      <select class="in" id="fm" style="width:auto" aria-label="메인 계정 필터">${opt("", "전체 메인", UI.farmMain)}${opt("none", "미연결", UI.farmMain)}${opt("linked", "연결 완료", UI.farmMain)}${mains.map(m => opt(m.gid, `${m.name}${m.status === "hold" ? " (보류)" : ""} · ${cnt(m.gid)}개`, UI.farmMain)).join("")}</select>
      ${sel("fs", "체류 상태", STAY, UI.farmStay)}${sel("fp", "휴가증", PASS, UI.farmPass)}${sel("fmt", "매칭", MATCH, UI.farmMatch)}
      <button class="btn" data-act="farmReset" type="button">필터 초기화</button></div>
      ${A.admin ? `<div class="right"><button class="btn line" data-act="farmEdit" type="button">${ic("plus")} 농장 추가</button></div>` : ""}</div>
    <div class="bar"><span class="sub" role="status" data-qcount="{n}개 표시">${list.filter(f => qHit(fqt(f), UI.farmQ)).length}개 표시</span><button class="btn sm" data-act="farmUnlinked" type="button">미연결 ${all.filter(f => !linked(f)).length}개</button></div>
    ${keys.length ? `<div class="farmgrid">${keys.map(k => { const m = byId(k); return `<section class="card" data-qgroup${groups[k].some(f => qHit(fqt(f), UI.farmQ)) ? "" : " hidden"}><div class="card-h"><h3>${k === "_" ? `${ic("user")} 미연결` : `${av(m.name, "sm")} ${nm(m.name)}${m.status === "hold" ? " (보류)" : ""} <span class="sub num" style="font-weight:500">${esc(m.gid)} · ${sn(m.power)}</span>`}</h3><span class="tag">${groups[k].length}개</span></div>
      <div class="card-b" style="padding-top:4px;padding-bottom:4px">${groups[k].sort((a, b) => (b.power || 0) - (a.power || 0)).map(row).join("")}</div></section>`; }).join("")}</div>${qEmpty(UI.farmQ, list.map(fqt), "조건에 맞는 농장이 없어요", "card card-b empty")}`
      : `<div class="card card-b empty">${all.length ? "조건에 맞는 농장이 없어요" : "아직 등록된 농장이 없어요. 관리 → 농장 가져오기로 한 번에 넣을 수 있어요."}</div>`}`;
  },
  after() {
    bindSearch("fq", "farmQ");
    for (const [id, k] of [["fm", "farmMain"], ["fs", "farmStay"], ["fp", "farmPass"], ["fmt", "farmMatch"]]) $("#" + id).onchange = e => { UI[k] = e.target.value; rerender(); };
  },
};
ACTS.farmReset = () => { Object.assign(UI, { farmQ: "", farmMain: "", farmStay: "", farmPass: "", farmMatch: "" }); rerender(); };
ACTS.farmUnlinked = () => { UI.farmMain = "none"; rerender(); };
ACTS.farmEdit = el => {
  if (!adminOnly()) return;
  const id = el.dataset.id, f = id ? S.farms[id] : { stay: "", pass: "", match: "" };
  const s = (fid, map, v) => `<select class="in" id="${fid}">${Object.entries(map).map(([k, l]) => opt(k, l, v || "")).join("")}</select>`;
  openModal(`${dlgHead(id ? "농장 수정" : "농장 추가")}<div class="fgrid" style="grid-template-columns:1fr 1fr">
    <label class="f">농장 ID<input class="in num" id="fa_id" inputmode="numeric" value="${esc(f.fid || "")}" ${id ? "readonly" : ""}></label><label class="f">농장 닉네임<input class="in" id="fa_n" value="${esc(f.name || "")}"></label>
    <label class="f">전투력<input class="in num" id="fa_p" inputmode="numeric" value="${f.power ?? ""}"></label><label class="f">메인 계정<select class="in" id="fa_m">${opt("", "미연결", f.main)}${mlist().sort((a, b) => String(a.name).localeCompare(String(b.name), "ko")).map(m => opt(m.gid, m.name, f.main)).join("")}</select></label>
    <label class="f">체류 상태${s("fa_s", STAY, f.stay)}</label><label class="f">휴가증${s("fa_ps", PASS, f.pass)}</label><label class="f">매칭${s("fa_mt", MATCH, f.match)}</label>
    <label class="check" style="align-self:end"><input type="checkbox" id="fa_w" ${f.with ? "checked" : ""}> 요새 드롭 때 메인과 동행</label></div>
    <div class="dlg-f">${id ? `<button class="btn danger" id="fa_del" type="button" style="margin-right:auto">삭제</button>` : ""}<button class="btn" data-act="close" type="button">취소</button><button class="btn gold" id="fa_ok" type="button">저장</button></div>`, { wide: true });
  $("#fa_ok").onclick = async () => { const fid = ($("#fa_id").value || "").replace(/\D/g, ""), name = $("#fa_n").value.trim(); if (!fid || !name) return toast("농장 ID와 닉네임을 넣어 주세요");
    const main = $("#fa_m").value;
    await A.store.set("farms", fid, { fid, name, power: toInt($("#fa_p").value), main, auto: main === (f.main || "") ? !!f.auto : false, stay: $("#fa_s").value, pass: $("#fa_ps").value, match: $("#fa_mt").value, with: $("#fa_w").checked }); closeModal(); toast("저장했어요"); };
  if (id) $("#fa_del").onclick = async () => { if (await confirmDlg(`${f.name} 농장을 삭제할까요?`, "삭제", true)) await A.store.del("farms", id); };
};
export function autoLinkFarm(name) {
  const n = normName(name); if (n.length < 2) return null;
  let best = null, bl = 0;
  for (const m of mlist()) { const k = normName(m.name); if (k.length >= 2 && (n.startsWith(k) || n.includes(k)) && k.length > bl) { best = m.gid; bl = k.length; } }
  return best;
}

// ================= 오시리스 =================
export const NODES = [
  ["D4", "D4 · 아군 · 전쟁의 사원", "our", "탑", 250, 150], ["D3", "D3 · 아군 · 하늘의 제단", "our", "탑", 370, 205], ["D1", "D1 · 아군 · 사막의 제단", "our", "바텀", 370, 330], ["D2", "D2 · 아군 · 생명의 사원", "our", "바텀", 250, 385],
  ["oT", "탑 · 아군 · 오벨리스크", "our", "탑", 220, 60], ["oB", "바텀 · 아군 · 오벨리스크", "our", "바텀", 220, 470],
  ["pT", "탑 · 아군 · 전초기지", "our", "탑", 90, 120], ["pM", "중앙 · 아군 · 전초기지", "our", "중앙", 90, 268], ["pB", "바텀 · 아군 · 전초기지", "our", "바텀", 90, 415],
  ["A4", "A4 · 상대 · 사막의 제단", "enemy", "탑", 750, 150], ["A3", "A3 · 상대 · 생명의 사원", "enemy", "탑", 630, 205], ["A1", "A1 · 상대 · 전쟁의 사원", "enemy", "바텀", 630, 330], ["A2", "A2 · 상대 · 하늘의 제단", "enemy", "바텀", 750, 385],
  ["eoT", "탑 · 상대 · 오벨리스크", "enemy", "탑", 780, 60], ["eoB", "바텀 · 상대 · 오벨리스크", "enemy", "바텀", 780, 470],
  ["epT", "탑 · 상대 · 전초기지", "enemy", "탑", 910, 120], ["epM", "중앙 · 상대 · 전초기지", "enemy", "중앙", 910, 268], ["epB", "바텀 · 상대 · 전초기지", "enemy", "바텀", 910, 415],
  ["C", "중앙 · 오시리스의 관", "center", "중앙", 500, 268], ["anT", "탑 · 아누비스의 제단", "center", "탑", 500, 70], ["anB", "바텀 · 아누비스의 제단", "center", "바텀", 500, 465]];
const OROLES = [["retake", "탈환 공성장"], ["defend", "수성장"], ["rally", "집결 탑승"], ["fuel", "수성 주유"]];
const nodeShort = n => { const p = n[1].split(" · "); return p.length === 3 ? (/^[DA]\d$/.test(n[0]) ? `${n[0]} ${p[2]}` : p[2]) : p[1]; };
VIEWS.osiris = {
  hero() { const o = S.meta.osiris || {}, g = S.meta.osirisAgg || {}, same = g.rid && g.rid === o.rid;
    return { title: "오시리스", stats: [["clock", "진행 상태", o.open ? "진행" : "대기"], ["users", "응답", same ? g.n || 0 : 0, "명"], ["flag", "후보 시간", o.open ? (o.candidates || []).length : 0, "개"]] }; },
  render() {
    const o = S.meta.osiris || {}, g = S.meta.osirisAgg || {}, same = g.rid && g.rid === o.rid, asg = o.assign || {};
    const camp = o.camp || "SET", our = UI.side === "our";
    const node = NODES.find(n => n[0] === UI.node) || NODES[0];
    const ourCol = "#a8433a", enCol = "#2d5c9c";
    const fill = s => s === "center" ? "#6b4c19" : (s === "our") === our ? ourCol : enCol;
    const cands = o.candidates || [], max = Math.max(1, ...cands.map((_, i) => (same && g.picks?.[i]) || 0));
    const best = cands.map((_, i) => (same && g.picks?.[i]) || 0).reduce((b, v, i, arr) => v > arr[b] ? i : b, 0);
    return `${o.open ? `<section class="card"><div class="card-h"><h2>${ic("clock")}${esc(o.title || "오시리스 회차")}</h2><a class="btn gold" href="#osiris-vote">참여 가능 시간 응답하기</a></div>
      <div class="card-b">${cands.length ? cands.map((c, i) => { const v = (same && g.picks?.[i]) || 0; return `<div style="display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr) 50px;gap:12px;align-items:center;margin:8px 0"><span class="${i === best && v ? "gold-t" : ""}" style="font-weight:700">${esc(fmtKST(c, { month: "numeric", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }))}</span><div class="progress${i === best && v ? "" : " gold"}"><i style="width:${v / max * 100}%"></i></div><b class="num" style="text-align:right">${v}명</b></div>`; }).join("") : `<div class="sub">후보 시간이 아직 없어요.</div>`}
      <p class="sub" style="margin:10px 0 0">응답 ${same ? g.n || 0 : 0}명 · 개인별 응답은 공개되지 않아요.</p></div></section>`
      : `<div><h3 style="margin:0 0 4px">열린 회차가 없습니다.</h3><p class="sub" style="margin:0">전장 미리보기 · 진영을 고른 뒤 거점을 눌러 보세요.</p></div>`}
    <div class="bar"><div class="right"><button class="btn ${our ? "line" : ""}" type="button" data-act="oside" data-v="our">${camp} · 우리 진영</button><button class="btn ${!our ? "line" : ""}" type="button" data-act="oside" data-v="enemy">${camp === "SET" ? "ISET" : "SET"} · 상대 진영</button></div>
      <div class="right">${A.admin ? `<button class="btn" data-act="osirisCfg" type="button">${ic("gear")} 회차 설정</button>` : ""}</div></div>
    <div class="mapwrap"><div>
      <svg class="omap" viewBox="0 0 1000 530" role="img" aria-label="오시리스 전장 거점 배치도">
        <defs><linearGradient id="sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3c48d"/><stop offset="1" stop-color="#caa36a"/></linearGradient></defs>
        <rect width="1000" height="530" fill="url(#sand)"/>
        <g fill="#b98f57" opacity=".45"><ellipse cx="160" cy="210" rx="90" ry="22"/><ellipse cx="820" cy="300" rx="110" ry="26"/><ellipse cx="420" cy="430" rx="80" ry="18"/><ellipse cx="610" cy="110" rx="90" ry="20"/></g>
        <g stroke="#a27a45" stroke-width="10" stroke-linecap="round" fill="none" opacity=".35"><path d="M90 268 H910"/><path d="M90 120 C300 90 700 90 910 120"/><path d="M90 415 C300 450 700 450 910 415"/></g>
        <text x="20" y="30" font-size="15" font-weight="800" fill="${our ? ourCol : enCol}">${our ? camp : camp === "SET" ? "ISET" : "SET"} · 우리 진영</text>
        <text x="980" y="30" font-size="15" font-weight="800" fill="${our ? enCol : ourCol}" text-anchor="end">상대 진영</text>
        ${NODES.map(n => { const lab = nodeShort(n), w = Math.max(90, Array.from(lab).length * 13 + 20); return `<g class="node${n[0] === UI.node ? " on" : ""}" data-act="onode" data-id="${n[0]}" role="button" tabindex="0" aria-label="${esc(n[1])}"><rect x="${n[4] - w / 2}" y="${n[5] - 15}" width="${w}" height="30" rx="7" fill="${fill(n[2])}" stroke="${n[0] === UI.node ? "#fff" : "#00000055"}"/><text x="${n[4]}" y="${n[5] + 5}" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fff">${esc(lab)}</text>${asg[n[0]] && Object.values(asg[n[0]]).some(Boolean) ? `<circle cx="${n[4] + w / 2 - 4}" cy="${n[5] - 13}" r="6" fill="#55d6b0" stroke="#0b111c" stroke-width="2"/>` : ""}</g>`; }).join("")}
      </svg>
      <div class="legend" style="margin-top:10px;justify-content:center;flex-wrap:wrap"><span><i style="background:${ourCol}"></i>우리 진영</span><span><i style="background:${enCol}"></i>상대 진영</span><span class="sub">D 수성 · A 공성 · 거점 ${NODES.length}개</span><span><i style="background:#55d6b0;border-radius:50%"></i>임무 배정됨</span></div>
      <p class="sub" style="text-align:center;margin:4px 0 0">배치도는 대략적인 위치를 나타낸 그림이에요.</p></div>
      <aside class="card card-b opanel" aria-label="거점 정보"><div class="sub">${node[2] === "center" ? "중앙" : (node[2] === "our") === our ? "우리 진영" : "상대 진영"} · ${node[3]}</div><h3 style="margin:0;color:var(--gold2)">${esc(node[1])}</h3>
        <select class="in" id="onodeSel" aria-label="거점 선택">${NODES.map(n => opt(n[0], n[1], UI.node)).join("")}</select>
        <div>${OROLES.map(([k, l]) => `<div class="orow"><span class="mute-t">${l}</span>${A.admin ? `<select class="in" style="width:58%;min-height:36px;padding:4px 8px;font-size:14px" data-orole="${k}" aria-label="${l}">${memberOpts(asg[node[0]]?.[k], "—")}</select>` : `<b>${esc(asg[node[0]]?.[k] ? nameOf(asg[node[0]][k]) : "—")}</b>`}</div>`).join("")}</div></aside></div>
    <div class="bar"><h3 style="margin:0">거점별 임무</h3><span class="sub">바텀 · D1 / A1 · 바텀 · D2 / A2 · 탑 · D3 / A3 · 탑 · D4 / A4</span></div>
    <div class="nodes">${NODES.map(n => { const a = asg[n[0]] || {}, who = OROLES.filter(([k]) => a[k]).map(([k, l]) => `${l} ${nameOf(a[k])}`); return `<button type="button" class="${n[0] === UI.node ? "on" : ""}" data-act="onode" data-id="${n[0]}"><strong>${esc(n[1])}</strong><span>${who.length ? esc(who.join(" · ")) : "미배정"}</span></button>`; }).join("")}</div>
    <div class="foot"><span>수정 ${stamp(o.updatedAt)}</span></div>`;
  },
  after() {
    $("#onodeSel").onchange = e => { UI.node = e.target.value; rerender(); };
    document.querySelectorAll("[data-orole]").forEach(s => s.onchange = async () => {
      const o = S.meta.osiris || {}, asg = JSON.parse(JSON.stringify(o.assign || {}));
      asg[UI.node] = { ...(asg[UI.node] || {}), [s.dataset.orole]: s.value || null };
      await A.store.setMeta("osiris", { assign: asg, updatedAt: now() }); toast("배정했어요");
    });
    document.querySelectorAll(".omap .node").forEach(g => g.onkeydown = e => { if (e.key === "Enter") { UI.node = g.dataset.id; rerender(); } });
  },
};
ACTS.oside = el => { UI.side = el.dataset.v; rerender(); };
ACTS.onode = el => { UI.node = el.dataset.id; rerender(); };
ACTS.osirisCfg = () => {
  if (!adminOnly()) return;
  const o = S.meta.osiris || {};
  const toLocal = iso => { const d = new Date(iso); if (isNaN(d)) return ""; const k = new Date(d.getTime() + 9 * 3600e3); return k.toISOString().slice(0, 16).replace("T", " "); };
  openModal(`${dlgHead("오시리스 회차 설정")}<div class="fgrid" style="grid-template-columns:1fr">
    <label class="f">회차 이름<input class="in" id="os_t" value="${esc(o.title || "")}" placeholder="예: 12월 4주차 오시리스"></label>
    <label class="f">우리 진영<select class="in" id="os_c">${opt("SET", "SET · 세트", o.camp || "SET")}${opt("ISET", "ISET · 이세트", o.camp)}</select></label>
    <label class="f">후보 시간 (한 줄에 하나, 한국시간 "2026-12-27 21:00" 형식)<textarea class="in" id="os_cand">${esc((o.candidates || []).map(toLocal).join("\n"))}</textarea></label></div>
    <p class="note">"새 회차로 열기"를 누르면 응답이 처음부터 다시 모여요. "저장"은 응답을 유지해요.</p>
    <div class="dlg-f">${o.open ? `<button class="btn danger" id="os_close" type="button" style="margin-right:auto">회차 닫기</button>` : ""}<button class="btn" data-act="close" type="button">취소</button>${o.open ? `<button class="btn" id="os_save" type="button">저장</button>` : ""}<button class="btn gold" id="os_new" type="button">새 회차로 열기</button></div>`);
  const parse = () => $("#os_cand").value.split("\n").map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/(\d{4})[-./](\d{1,2})[-./](\d{1,2})[ T]+(\d{1,2}):(\d{2})/); if (!m) return null; const d = new Date(`${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T${m[4].padStart(2, "0")}:${m[5]}:00+09:00`); return isNaN(d) ? null : d.toISOString(); });
  const go = async fresh => { const c = parse(); if (c.some(x => !x)) return toast("시간 형식을 확인해 주세요 (예: 2026-12-27 21:00)");
    const d = { title: $("#os_t").value.trim(), camp: $("#os_c").value, candidates: c, open: true, updatedAt: now() };
    if (fresh) { d.rid = uidGen(); await A.store.batch([["meta", "osiris", d], ["meta", "osirisAgg", { rid: d.rid, n: 0, gids: {}, picks: {} }, false]]); } else await A.store.setMeta("osiris", d);
    closeModal(); toast("저장했어요"); };
  $("#os_new").onclick = () => go(true);
  if (o.open) { $("#os_save").onclick = () => go(false); $("#os_close").onclick = async () => { await A.store.setMeta("osiris", { open: false, updatedAt: now() }); closeModal(); }; }
};

// ================= KvK 기여도 =================
const kills = m => { const a = gain(m, "t4"), b = gain(m, "t5"); return a == null && b == null ? null : (a || 0) + (b || 0); };
const CS = { merit: m => m.merit, pct: m => m.merit, t5: m => gain(m, "t5"), t4: m => gain(m, "t4"), kills, dead: m => gain(m, "dead"), gain: m => gain(m), power: m => m.power, name: m => m.name };
VIEWS.contrib = {
  hero() { const a = activeM(), g = settings().goalMerit; return { title: "KvK 기여도", stats: [["target", "총 시즌 공훈", sn(sum(a, m => m.merit))], ["check", "공훈 목표 달성", g ? `${a.filter(m => (m.merit || 0) >= g).length}/${a.length}` : "—", g ? "명" : ""], ["swords", "처치 증가", sn(sum(a, kills))]] }; },
  render() {
    const st = settings(), a = activeM(), g = st.goalMerit, pend = Object.values(S.reports).filter(r => r.status === "pending").length;
    const short = g ? a.filter(m => (m.merit || 0) < g).sort((x, y) => (x.merit || 0) - (y.merit || 0)) : [];
    const f = CS[UI.cSort] || CS.merit;
    const rows = [...a].sort((x, y) => { const p = f(x), q = f(y); if (p == null && q == null) return 0; if (p == null) return 1; if (q == null) return -1; return (typeof p === "string" ? p.localeCompare(q, "ko") : p - q) * UI.cDir; });
    const th = (k, l) => `<th scope="col"><button type="button" class="${UI.cSort === k ? "on" : ""}" data-act="csort" data-k="${k}">${l}${UI.cSort === k ? (UI.cDir < 0 ? " ↓" : " ↑") : ""}</button></th>`;
    const mine = Object.values(S.reports).filter(r => r.uid === A.uid);
    return `<div class="kpis">
      <div class="kpi lead"><h3>총 시즌 공훈</h3><div class="v gold-t num">${nf(sum(a, m => m.merit))}</div><div class="s">공훈 기록 ${a.filter(m => isNum(m.merit)).length} / ${a.length}명</div></div>
      <div class="kpi"><h3>1인 공훈 목표</h3><div class="v num">${g ? nf(g) : "미설정"}</div><div class="s">${g ? `달성 ${a.filter(m => (m.merit || 0) >= g).length}명 · 미달 ${short.length}명` : "관리 → 시즌 설정에서 정해요"}</div></div>
      <div class="kpi"><h3>처치 증가 (T4+T5)</h3><div class="v num">${nf(sum(a, kills))}</div><div class="s num">T5 ${nf(sum(a, m => gain(m, "t5")))} / T4 ${nf(sum(a, m => gain(m, "t4")))}</div></div>
      <div class="kpi"><h3>전사 증가</h3><div class="v red-t num">${nf(sum(a, m => gain(m, "dead")))}</div><div class="s">KvK 첫 기록 대비</div></div>
      <div class="kpi"><h3>검토 대기</h3><div class="v num">${pend}건</div><div class="s">${A.admin ? `<a href="#admin" class="gold-t">관리에서 승인하기</a>` : "관리자가 승인하면 반영돼요"}</div></div></div>
    <section class="card"><div class="card-b bar"><div><b>내 기록 제출</b><div class="sub">본인 프로필을 고르고 게임 화면의 숫자를 넣으면, 관리자가 확인한 뒤 반영돼요. 로그인은 필요 없어요.</div>
      ${mine.length ? `<div class="chips" style="margin-top:8px">${mine.map(r => `<span class="tag ${r.status === "approved" ? "mint" : r.status === "rejected" ? "red" : "gold"}">${nm(nameOf(r.gid))} · ${r.status === "approved" ? "반영됨" : r.status === "rejected" ? "반려됨" : "검토 대기"}</span>`).join("")}</div>` : ""}</div>
      <a class="btn gold" href="#submit">${ic("upload")} 내 기록 제출하기</a></div></section>
    ${short.length ? `<section class="card"><div class="card-h"><h2>${ic("target")}공훈 목표 미달 <span class="cnt-g">${short.length}명</span></h2><span class="sub">목표 ${nf(g)}</span></div><div class="card-b"><div class="mgrid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${short.map(m => { const p = Math.min(100, (m.merit || 0) / g * 100); return `<div style="background:var(--panel2);border-radius:10px;padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${nm(m.name)}</b><span class="num">${nf(m.merit || 0)}</span></div><div class="progress gold" style="height:6px;margin:8px 0"><i style="width:${p}%"></i></div><div class="sub red-t num">${nf(g - (m.merit || 0))} 부족 · ${p.toFixed(0)}%</div></div>`; }).join("")}</div></div></section>` : ""}
    <section class="card"><div class="card-h"><h2>${ic("chart")}개인별 기여 순위</h2><div class="right" style="display:flex;gap:8px">${searchBox("q", UI.q, "닉네임 또는 ID 검색")}<button class="btn" data-act="csv" type="button">CSV 받기</button></div></div>
      <div class="scroll"><table class="t"><thead><tr><th scope="col">#</th>${th("name", "멤버")}${th("merit", "시즌 공훈")}${th("pct", "달성률")}${th("t5", "T5 처치")}${th("t4", "T4 처치")}${th("kills", "총 처치")}${th("dead", "전사")}${th("gain", "증가 KP")}${th("power", "전투력")}</tr></thead>
      <tbody>${rows.length ? rows.map((m, i) => `<tr ${qAttr(qText(m.name, m.gid), UI.q)} data-act="member" data-gid="${esc(m.gid)}" style="cursor:pointer"><td class="num mute-t">${i + 1}</td><td><b>${nm(m.name)}</b> <span class="sub num">${esc(m.gid)}</span></td><td class="num gold-t"><b>${nf(m.merit)}</b></td><td>${g && isNum(m.merit) ? `<span class="pct${m.merit >= g ? " done" : ""}">${Math.round(m.merit / g * 100)}%</span>` : "—"}</td><td class="num">${nf(gain(m, "t5"))}</td><td class="num">${nf(gain(m, "t4"))}</td><td class="num"><b>${nf(kills(m))}</b></td><td class="num red-t">${nf(gain(m, "dead"))}</td><td class="num mint-t">${signed(gain(m))}</td><td class="num">${nf(m.power)}</td></tr>`).join("") + `<tr data-qempty${rows.length && !rows.some(m => qHit(qText(m.name, m.gid), UI.q)) ? "" : " hidden"}><td colspan="10" class="empty" style="text-align:center">검색 결과가 없어요</td></tr>` : `<tr><td colspan="10" class="empty" style="text-align:center">아직 기록이 없어요</td></tr>`}</tbody></table></div></section>
    <div class="foot"><span>처치·전사는 KvK 첫 기록 대비 증가분이에요. 공훈은 최근 기록 값이에요.</span><span>${stamp(st.dataAt)} 기준</span></div>`;
  },
  after() { bindSearch("q", "q"); },
};
ACTS.csort = el => { const k = el.dataset.k; if (UI.cSort === k) UI.cDir *= -1; else { UI.cSort = k; UI.cDir = k === "name" ? 1 : -1; } rerender(); };
ACTS.csv = () => {
  const g = settings().goalMerit, head = ["닉네임", "ID", "시즌공훈", "달성률", "T5처치증가", "T4처치증가", "총처치증가", "전사증가", "증가KP", "누적KP", "전투력", "역할"];
  const q = v => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const lines = activeM().map(m => [m.name, m.gid, m.merit, g && isNum(m.merit) ? Math.round(m.merit / g * 100) + "%" : "", gain(m, "t5"), gain(m, "t4"), kills(m), gain(m, "dead"), gain(m), m.kp, m.power, (m.roles || []).join("/")].map(q).join(","));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + [head.join(","), ...lines].join("\n")], { type: "text/csv" }));
  a.download = `kingdom_${KD}_kvk.csv`; document.body.appendChild(a); a.click(); a.remove();
};
