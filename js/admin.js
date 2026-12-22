// 관리 화면: 시즌 설정, 데이터 가져오기, 농장 가져오기, KvK 기준, 제출 승인, 참전 조사 설정, 백업, 예시 데이터
import { nm, S, UI, A, VIEWS, ACTS, KD, $, esc, nf, sn, isNum, toInt, now, uidGen, av, ic, stamp, settings, mlist, byId, sum,
  openModal, closeModal, dlgHead, confirmDlg, toast, rerender, applyAttend, applyOsiris, ROLES } from "./core.js";
import { autoLinkFarm } from "./views.js";

// ---------- 붙여넣기 파서 ----------
function splitLine(line, d) {
  if (d === "\t") return line.split("\t").map(s => s.trim());
  const out = []; let cur = "", q = false;
  for (let i = 0; i < line.length; i++) { const c = line[i];
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === d) { out.push(cur.trim()); cur = ""; } else cur += c; }
  out.push(cur.trim()); return out;
}
const COLS = [
  ["gid", /(^|\s)(id|아이디)$|governor ?id|총독 ?id|멤버 ?id|^id/i],
  ["gain", /gain|증가|획득/i],
  ["kp", /kill ?points?|^kp$|누적 ?kp|kp|킬 ?포인트|처치 ?점수/i],
  ["power", /power|전투력/i],
  ["t5", /t5|5단계/i], ["t4", /t4|4단계/i],
  ["dead", /dead|전사|사망/i], ["merit", /merit|공훈/i],
  ["exchange", /교환비|exchange|ratio/i],
  ["main", /main|메인|본캐/i],
  ["rank", /^(rank|직책|등급|연맹 ?등급)$/i],
  ["name", /name|닉네임|이름|governor|멤버|지도자|총독|농장/i]];
export function parsePaste(text, fallback) {
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+$/, "")).filter(l => l.trim());
  if (!lines.length) return { rows: [], cols: [] };
  const d = lines[0].includes("\t") ? "\t" : lines[0].includes(",") ? "," : ";";
  const first = splitLine(lines[0], d);
  const isHeader = first.filter(c => c && isNaN(String(c).replace(/[,\s]/g, ""))).length >= Math.max(2, first.length - 1) && !/^\d{5,}$/.test(first[0]);
  let map;
  if (isHeader) {
    map = first.map(h => { for (const [k, re] of COLS) if (re.test(h.trim())) return k; return null; });
    const seen = new Set(); map = map.map(k => (k && !seen.has(k) ? (seen.add(k), k) : null));
  } else map = fallback.slice(0, first.length);
  const rows = (isHeader ? lines.slice(1) : lines).map(l => { const c = splitLine(l, d), r = {}; map.forEach((k, i) => { if (k) r[k] = c[i]; }); return r; });
  return { rows, cols: map.filter(Boolean), header: isHeader };
}

// ---------- 관리 화면 ----------
const sec = (id, title, icon, body) => `<section class="card" id="${id}"><div class="card-h"><h2>${ic(icon)}${title}</h2></div><div class="card-b">${body}</div></section>`;
const kstInput = iso => { if (!iso) return ""; const k = new Date(new Date(iso).getTime() + 9 * 3600e3); return k.toISOString().slice(0, 13); };
VIEWS.admin = {
  hero() { const p = Object.values(S.reports).filter(r => r.status === "pending").length; return { title: "관리", stats: [["upload", "검토 대기", p, "건"], ["users", "명단", mlist().length, "명"], ["clock", "명단 갱신", S.meta.settings?.dataAt ? stamp(S.meta.settings.dataAt).replace(" KST", "") : "—"]] }; },
  render() {
    const st = settings(), pend = Object.values(S.reports).filter(r => r.status === "pending").sort((a, b) => String(a.at).localeCompare(String(b.at)));
    const ac = S.meta.attendCfg, start = ac ? kstInput(ac.start) : (() => { const d = new Date(Date.now() + 9 * 3600e3); const day = d.getUTCDay(); d.setUTCDate(d.getUTCDate() + ((6 - day + 7) % 7 || 7)); d.setUTCHours(6, 0, 0, 0); return d.toISOString().slice(0, 13); })();
    const fmtR = r => ["power", "kp", "t5", "t4", "dead", "merit"].filter(k => isNum(r[k])).map(k => `${{ power: "전투력", kp: "KP", t5: "T5", t4: "T4", dead: "전사", merit: "공훈" }[k]} ${nf(r[k])}`).join(" · ");
    return `<nav class="chips" aria-label="관리 메뉴">${[["a-rep", "제출 검토"], ["a-imp", "데이터 가져오기"], ["a-farm", "농장 가져오기"], ["a-base", "KvK 기준"], ["a-att", "참전 시간 조사"], ["a-prep", "KvK 사전 조사"], ["a-set", "시즌 설정"], ["a-bak", "백업"], ["a-sample", "예시 데이터"]].map(([i, l]) => `<a class="btn sm" href="#${i}" data-act="jump" data-id="${i}">${l}</a>`).join("")}</nav>
    ${sec("a-rep", `기록 제출 검토 <span class="cnt-g">${pend.length}건</span>`, "upload", pend.length ? pend.map(r => { const m = byId(r.gid) || { name: r.gid };
      return `<div class="entry"><div class="entry-h" style="flex-wrap:wrap"><div style="display:flex;gap:10px;align-items:center">${av(m.name, "sm")}<div><b>${nm(m.name)}</b> <span class="sub num">#${esc(r.gid)}</span><div class="sub num">${esc(fmtR(r))}</div>${r.note ? `<div class="sub">메모: ${esc(r.note)}</div>` : ""}<div class="sub">${stamp(r.at)}</div></div></div>
        <div style="display:flex;gap:6px"><button class="btn sm danger" data-act="repNo" data-id="${esc(r.uid + "_" + r.gid)}" type="button">반려</button><button class="btn sm gold" data-act="repOk" data-id="${esc(r.uid + "_" + r.gid)}" type="button">승인</button></div></div></div>`; }).join("") : `<p class="sub" style="margin:0">검토할 제출이 없어요. 연맹원에게 <b>KvK 기여도 → 내 기록 제출하기</b> 링크를 알려 주세요: <button class="btn sm" data-act="copyLinkTo" data-v="submit" type="button">${ic("link").replace("<svg", '<svg style="width:14px;height:14px"')} 제출 링크 복사</button></p>`)}
    ${sec("a-imp", "데이터 가져오기 (전투력 · KP · 처치 · 공훈)", "upload", `<p class="sub" style="margin-top:0">ProKingdoms·엑셀·구글 시트에서 표를 복사해 붙여넣으세요. 첫 줄이 제목이면 열을 자동으로 알아봐요 (ID, 닉네임, 전투력, KP, KP 증가, T4, T5, 전사, 공훈, 교환비). 제목이 없으면 <b>ID · 닉네임 · 전투력 · KP</b> 순서로 읽어요.</p>
      <textarea class="in" id="impTxt" placeholder="ID&#9;닉네임&#9;전투력&#9;KP&#10;31677102&#9;Nova&#9;95605752&#9;14892944955"></textarea>
      <div style="display:flex;flex-wrap:wrap;gap:4px 18px;margin:10px 0"><label class="check"><input type="checkbox" id="impNew" ${mlist().length ? "" : "checked"}> 명단에 없는 ID는 새 멤버로 추가</label><label class="check"><input type="checkbox" id="impStamp" checked> 명단 갱신 시각을 지금으로</label></div>
      <div id="impPrev"></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="impBuiltin" type="button">SH2 명단 불러오기 (12/22)</button><label class="btn">파일 불러오기<input type="file" id="impFile" accept=".tsv,.csv,.txt,text/plain,text/csv,text/tab-separated-values" hidden></label><button class="btn" data-act="impPreview" type="button">미리 보기</button><button class="btn gold" data-act="impApply" type="button">적용</button></div>`)}
    ${sec("a-farm", "농장 가져오기", "wheat", `<p class="sub" style="margin-top:0">농장 ID · 닉네임 · 전투력 (· 메인 ID) 순서, 또는 제목 줄을 넣어 붙여넣으세요. 메인 ID가 없으면 닉네임이 비슷한 멤버에 자동으로 연결해요. 전투력 ${sn(st.farmMin)} 미만은 건너뛰어요.</p>
      <textarea class="in" id="farmTxt" placeholder="농장ID&#9;닉네임&#9;전투력&#9;메인ID"></textarea>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn gold" data-act="farmImp" type="button">농장 넣기</button><button class="btn" data-act="farmRelink" type="button">미연결 농장 자동 연결 다시 하기</button></div>`)}
    ${sec("a-base", "KvK 시작 기준", "target", `<p style="margin-top:0">증가 KP·처치·전사는 <b>KvK 첫 기록</b>과 비교해서 계산해요. 새 KvK가 시작되면 지금 값을 기준으로 다시 잡아 주세요.</p>
      <p class="sub">현재 기준: ${stamp(st.baseAt)} · 기준이 있는 멤버 ${mlist().filter(m => isNum(m.kpBase)).length}명</p><button class="btn line" data-act="rebase" type="button">지금 값으로 기준 다시 잡기</button>`)}
    ${sec("a-att", "참전 시간 조사", "clock", `${ac ? `<p class="note" style="margin-top:0">진행 중: <b>${esc(ac.title)}</b> · ${ac.open === false ? "마감됨" : "응답 받는 중"} · 응답 ${S.meta.attendAgg?.sid === ac.sid ? S.meta.attendAgg.n || 0 : 0}명 <button class="btn sm" data-act="copyLinkTo" data-v="attend" type="button">${ic("link").replace("<svg", '<svg style="width:14px;height:14px"')} 조사 링크 복사</button></p>` : ""}
      <div class="fgrid"><label class="f">제목<input class="in" id="at_t" value="${esc(ac?.title || "참전 시간 조사")}"></label><label class="f">대상<input class="in" id="at_g" value="${esc(ac?.target || "전원 대상")}"></label>
      <label class="f">시작 (한국시간, 정시)<input class="in" id="at_s" type="datetime-local" step="3600" value="${esc(start)}:00"></label><label class="f">기간<select class="in" id="at_d">${[1, 2, 3].map(n => `<option value="${n}" ${(ac?.days || 2) === n ? "selected" : ""}>${n}일 (${n * 24}시간)</option>`).join("")}</select></label></div>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn gold" data-act="attNew" type="button">새 조사 시작</button>${ac ? `<button class="btn" data-act="attSave" type="button">제목·대상만 저장</button><button class="btn" data-act="attToggle" type="button">${ac.open === false ? "다시 열기" : "응답 마감"}</button>` : ""}</div>
      <p class="sub">새 조사를 시작하면 이전 응답은 집계에서 빠져요. 시작 시각·기간을 바꾸려면 새 조사로 시작해 주세요.</p>`)}
    ${(() => { const pc = S.meta.prepCfg || {}, pn = (S.meta.prepAgg?.sid || "default") === (pc.sid || "default") ? S.meta.prepAgg?.n || 0 : 0;
      return sec("a-prep", "KvK 사전 조사 (자원·가속)", "wheat", `<p class="note" style="margin-top:0"><b>${esc(pc.title || "KvK 사전 조사")}</b> · ${pc.open === false ? "마감됨" : "응답 받는 중"} · 응답 ${pn}명
        <button class="btn sm" data-act="copyLinkTo" data-v="prep" type="button">${ic("link").replace("<svg", '<svg style="width:14px;height:14px"')} 조사 링크 복사</button> <a class="btn sm" href="#prep-list">전체 현황 보기</a></p>
      <label class="f">제목<input class="in" id="pr_t" value="${esc(pc.title || "KvK 사전 조사")}"></label>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn" data-act="prepSave" type="button">제목 저장</button><button class="btn" data-act="prepToggle" type="button">${pc.open === false ? "다시 열기" : "응답 마감"}</button><button class="btn gold" data-act="prepNew" type="button">새 조사 시작</button></div>
      <p class="sub">개인별 숫자는 관리자만 볼 수 있고, 연맹원에게는 응답 인원만 보여요. 새 조사를 시작하면 이전 응답은 현황에서 빠져요 (지워지지는 않아요).</p>`); })()}
    ${sec("a-set", "시즌 설정", "gear", `<div class="fgrid"><label class="f">KvK 이름<input class="in" id="st_k" value="${esc(st.kvkName)}" placeholder="예: 2026 겨울 KvK"></label><label class="f">1인 공훈 목표<input class="in num" id="st_g" inputmode="numeric" value="${st.goalMerit || ""}"></label>
      <label class="f">스웜 대상 최소 전투력<input class="in num" id="st_sw" inputmode="numeric" value="${st.swarmMin || ""}"></label><label class="f">농장 최소 전투력<input class="in num" id="st_fm" inputmode="numeric" value="${st.farmMin || ""}"></label>
      <label class="f">데이터 출처 이름<input class="in" id="st_src" value="${esc(st.source)}" placeholder="ProKingdoms"></label><label class="f">출처 링크 (https://)<input class="in" id="st_url" value="${esc(st.sourceUrl)}" placeholder="https://prokingdoms.com/..."></label></div>
      <div style="margin-top:12px"><button class="btn gold" data-act="saveSet" type="button">설정 저장</button></div>`)}
    ${sec("a-bak", "백업", "copy", `<p class="sub" style="margin-top:0">모든 기록을 파일 하나로 받아 두거나, 받아 둔 파일로 되돌릴 수 있어요.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-act="backup" type="button">백업 파일 받기</button><label class="btn">백업에서 복원<input type="file" id="restore" accept=".json,application/json" hidden></label></div>`)}
    ${sec("a-sample", "예시 데이터", "users", `${st.sample ? `<p style="margin-top:0">지금 예시 데이터가 들어 있어요. 실제 명단을 넣기 전에 지워 주세요.</p><button class="btn danger" data-act="wipe" data-v="sample" type="button">예시 데이터 지우기</button>` : `<p class="sub" style="margin-top:0">화면을 미리 보고 싶을 때 가짜 멤버 32명과 농장·깃발·조사 응답을 넣을 수 있어요.</p><button class="btn" data-act="loadSample" type="button" ${mlist().length ? "disabled" : ""}>예시 데이터 넣기</button>${mlist().length ? `<span class="sub" style="margin-left:8px">명단이 비어 있을 때만 넣을 수 있어요</span>` : ""}`}
      <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px"><button class="btn danger" data-act="wipe" data-v="all" type="button">모든 기록 지우기</button></div>`)}`;
  },
  after() {
    const r = $("#restore"); if (r) r.onchange = restore;
    const f = $("#impFile"); if (f) f.onchange = async () => { const file = f.files?.[0]; if (!file) return; $("#impTxt").value = (await file.text()).replace(/^\uFEFF/, ""); f.value = ""; ACTS.impPreview(); };
  },
};
ACTS.jump = el => document.getElementById(el.dataset.id)?.scrollIntoView({ behavior: "smooth" });
ACTS.copyLinkTo = el => navigator.clipboard?.writeText(location.origin + location.pathname + "#" + el.dataset.v).then(() => toast("링크를 복사했어요"), () => toast(location.origin + location.pathname + "#" + el.dataset.v));

// ---------- 제출 승인 ----------
async function review(id, ok) {
  const r = S.reports[id]; if (!r) return;
  const ops = [["reports", id, { status: ok ? "approved" : "rejected", reviewedAt: now() }]];
  if (ok) {
    const m = byId(r.gid);
    if (!m) { toast("명단에 없는 ID예요. 먼저 멤버를 추가해 주세요."); return; }
    const d = {};
    for (const k of ["power", "kp", "t4", "t5", "dead", "merit"]) if (isNum(r[k])) { d[k] = r[k]; if (["kp", "t4", "t5", "dead"].includes(k) && !isNum(m[k + "Base"])) d[k + "Base"] = r[k]; }
    if (isNum(r.kp)) d.kpAt = now();
    ops.push(["members", r.gid, d]);
  }
  await A.store.batch(ops); toast(ok ? "승인해서 반영했어요" : "반려했어요");
}
ACTS.repOk = el => review(el.dataset.id, true);
ACTS.repNo = el => review(el.dataset.id, false);

// ---------- 데이터 가져오기 ----------
function buildImport() {
  const { rows, cols, header } = parsePaste($("#impTxt").value, ["gid", "name", "power", "kp"]);
  const addNew = $("#impNew").checked, res = { upd: [], add: [], skip: 0, notIn: 0, cols, header };
  for (const r of rows) {
    const gid = String(r.gid || "").replace(/\D/g, ""); if (!gid) { res.skip++; continue; }
    const m = S.members[gid];
    if (!m && !addNew) { res.notIn++; continue; }
    const d = { gid };
    if (r.name) d.name = r.name;
    for (const k of ["power", "kp", "t4", "t5", "dead", "merit"]) { const v = toInt(r[k]); if (v !== null) d[k] = v; }
    const ex = parseFloat(String(r.exchange || "").replace(/[^\d.]/g, "")); if (!isNaN(ex)) d.exchange = String(r.exchange).includes("%") && ex > 0 ? +(100 / ex).toFixed(2) : ex;
    const g = toInt(r.gain);
    if (isNum(d.kp)) { d.kpAt = now(); if (g !== null) d.kpBase = d.kp - g; else if (!m || !isNum(m.kpBase)) d.kpBase = d.kp; }
    for (const k of ["t4", "t5", "dead"]) if (isNum(d[k]) && (!m || !isNum(m[k + "Base"]))) d[k + "Base"] = d[k];
    const officer = /^r[45]$/i.test(String(r.rank || "").trim());
    if (officer && m && !(m.roles || []).includes("임원")) d.roles = [...(m.roles || []), "임원"];
    if (!m) { if (!d.name) d.name = "#" + gid; d.status = "active"; d.roles = officer ? ["임원"] : []; res.add.push(d); } else res.upd.push(d);
  }
  return res;
}
ACTS.impPreview = () => {
  const r = buildImport(), lab = { gid: "ID", name: "닉네임", power: "전투력", kp: "KP", gain: "KP 증가", t4: "T4", t5: "T5", dead: "전사", merit: "공훈", exchange: "교환비", main: "메인", rank: "직책(R4·R5→임원)" };
  $("#impPrev").innerHTML = `<div class="note" style="margin-bottom:10px">읽은 열: <b>${r.cols.map(c => lab[c] || c).join(" · ") || "없음"}</b>${r.header ? "" : " (제목 줄 없음)"}<br>갱신 ${r.upd.length}명 · 새로 추가 ${r.add.length}명 · 건너뜀 ${r.skip + r.notIn}줄${r.notIn ? ` (명단에 없는 ID ${r.notIn}개 — 넣으려면 "새 멤버로 추가"를 켜 주세요)` : ""}${r.add.length ? `<br>새 멤버: ${r.add.slice(0, 8).map(d => nm(d.name)).join(", ")}${r.add.length > 8 ? " …" : ""}` : ""}</div>`;
};
ACTS.impBuiltin = async el => {
  let txt; try { const r = await fetch("data/sh2_members_1365.csv", { cache: "no-store" }); if (!r.ok) throw 0; txt = (await r.text()).replace(/^\uFEFF/, ""); } catch { return toast("명단 파일을 불러오지 못했어요. 새로고침 후 다시 해 주세요."); }
  if (el?.dataset.v === "apply") { location.hash = "#admin"; await new Promise(r => setTimeout(r, 250)); }
  const t = $("#impTxt"), n = $("#impNew"); if (!t) return;
  t.value = txt; if (n) n.checked = true; ACTS.impPreview();
  if (el?.dataset.v === "apply") { document.getElementById("a-imp")?.scrollIntoView({ behavior: "smooth" }); ACTS.impApply(); }
};
ACTS.impApply = async () => {
  const r = buildImport(); if (!r.upd.length && !r.add.length) return toast("넣을 줄이 없어요. 미리 보기로 확인해 주세요.");
  if (!(await confirmDlg(`갱신 ${r.upd.length}명, 새로 추가 ${r.add.length}명을 적용할까요?`, "적용"))) return;
  const ops = [...r.upd, ...r.add].map(d => ["members", d.gid, d]);
  const s = {}; if ($("#impStamp")?.checked ?? true) s.dataAt = now(); if ([...r.upd, ...r.add].some(d => isNum(d.exchange))) s.exchangeAt = now(); if (!settings().baseAt) s.baseAt = now();
  ops.push(["meta", "settings", s]);
  await A.store.batch(ops); toast("적용했어요");
};

// ---------- 농장 ----------
ACTS.farmImp = async () => {
  const { rows } = parsePaste($("#farmTxt").value, ["gid", "name", "power", "main"]), min = settings().farmMin || 0;
  const ops = []; let skip = 0, auto = 0;
  for (const r of rows) {
    const fid = String(r.gid || "").replace(/\D/g, ""), p = toInt(r.power);
    if (!fid || !r.name || (p !== null && p < min) || S.members[fid]) { skip++; continue; }
    let main = String(r.main || "").replace(/\D/g, ""), isAuto = false;
    if (!main || !S.members[main]) { main = autoLinkFarm(r.name) || ""; isAuto = !!main; if (isAuto) auto++; }
    const old = S.farms[fid] || {};
    ops.push(["farms", fid, { fid, name: r.name, power: p, main: old.main && !isAuto ? old.main : main, auto: old.main ? !!old.auto : isAuto, stay: old.stay || "", pass: old.pass || "", match: old.match || "" }]);
  }
  if (!ops.length) return toast("넣을 농장이 없어요");
  ops.push(["meta", "settings", { farmAt: now() }]);
  await A.store.batch(ops); toast(`농장 ${ops.length - 1}개를 넣었어요 (자동 연결 ${auto}개, 건너뜀 ${skip}줄)`);
};
ACTS.farmRelink = async () => {
  const ops = Object.values(S.farms).filter(f => !f.main || !S.members[f.main]).map(f => [f, autoLinkFarm(f.name)]).filter(([, g]) => g).map(([f, g]) => ["farms", f.fid, { main: g, auto: true }]);
  if (!ops.length) return toast("자동으로 연결할 농장을 찾지 못했어요");
  await A.store.batch(ops); toast(`${ops.length}개를 연결했어요`);
};

// ---------- 기준 ----------
ACTS.rebase = async () => {
  if (!(await confirmDlg("모든 멤버의 KP·처치·전사 기준을 지금 값으로 바꿀까요?\n증가 KP·처치·전사가 0부터 다시 시작하고, 시즌 공훈도 비워져요.", "기준 다시 잡기"))) return;
  const ops = mlist().map(m => ["members", m.gid, { kpBase: m.kp ?? null, t4Base: m.t4 ?? null, t5Base: m.t5 ?? null, deadBase: m.dead ?? null, merit: null }]);
  ops.push(["meta", "settings", { baseAt: now() }]); await A.store.batch(ops); toast("기준을 다시 잡았어요");
};

// ---------- 참전 시간 조사 ----------
const readStart = () => { const v = $("#at_s").value; if (!v) return null; const d = new Date(v.slice(0, 13) + ":00:00+09:00"); return isNaN(d) ? null : d.toISOString(); };
ACTS.attNew = async () => {
  const s = readStart(); if (!s) return toast("시작 시각을 넣어 주세요");
  if (S.meta.attendCfg && !(await confirmDlg("새 조사를 시작할까요? 지금까지의 응답은 집계에서 빠져요.", "새 조사 시작"))) return;
  const sid = uidGen();
  await A.store.batch([["meta", "attendCfg", { sid, title: $("#at_t").value.trim() || "참전 시간 조사", target: $("#at_g").value.trim() || "전원 대상", start: s, days: Number($("#at_d").value), open: true, createdAt: now() }, false], ["meta", "attendAgg", { sid, n: 0, cannot: 0, gids: {}, slots: {} }, false]]);
  toast("새 조사를 시작했어요. 조사 링크를 연맹원에게 보내 주세요.");
};
ACTS.prepSave = async () => { await A.store.setMeta("prepCfg", { title: $("#pr_t").value.trim() || "KvK 사전 조사" }); toast("저장했어요"); };
ACTS.prepToggle = async () => { const c = S.meta.prepCfg || {}; await A.store.setMeta("prepCfg", { open: c.open === false }); toast(c.open === false ? "다시 열었어요" : "마감했어요"); };
ACTS.prepNew = async () => {
  if (!(await confirmDlg("새 사전 조사를 시작할까요?\n지금까지 받은 응답은 현황에서 빠져요.", "새로 시작"))) return;
  await A.store.setMeta("prepCfg", { sid: uidGen(), title: $("#pr_t").value.trim() || "KvK 사전 조사", open: true, startedAt: now() }); toast("새 조사를 시작했어요");
};
ACTS.attSave = async () => { await A.store.setMeta("attendCfg", { title: $("#at_t").value.trim(), target: $("#at_g").value.trim() }); toast("저장했어요"); };
ACTS.attToggle = async () => { const c = S.meta.attendCfg; await A.store.setMeta("attendCfg", { open: c.open === false }); toast(c.open === false ? "다시 열었어요" : "마감했어요"); };

// ---------- 설정 ----------
ACTS.saveSet = async () => {
  const url = $("#st_url").value.trim();
  if (url && !/^https:\/\//.test(url)) return toast("출처 링크는 https:// 로 시작해야 해요");
  await A.store.setMeta("settings", { kvkName: $("#st_k").value.trim(), goalMerit: toInt($("#st_g").value) || 0, swarmMin: toInt($("#st_sw").value) || 0, farmMin: toInt($("#st_fm").value) || 0, source: $("#st_src").value.trim(), sourceUrl: url });
  toast("저장했어요");
};

// ---------- 백업 ----------
ACTS.backup = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ kingdom: KD, at: now(), data: A.store.dump() }, null, 1)], { type: "application/json" }));
  a.download = `kingdom_${KD}_backup_${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove();
};
async function restore(e) {
  const f = e.target.files[0]; if (!f) return;
  let j; try { j = JSON.parse(await f.text()); } catch { return toast("백업 파일을 읽을 수 없어요"); }
  const d = j.data || j; if (!d.members) return toast("백업 파일 형식이 아니에요");
  if (!(await confirmDlg(`백업(${j.at ? stamp(j.at) : "날짜 없음"})으로 명단 ${Object.keys(d.members).length}명, 농장 ${Object.keys(d.farms || {}).length}개를 되돌릴까요?\n같은 ID는 백업 값으로 덮어써요.`, "복원"))) return;
  const ops = [];
  for (const col of ["members", "farms", "flags"]) for (const [id, v] of Object.entries(d[col] || {})) ops.push([col, id, v, false]);
  for (const [id, v] of Object.entries(d.meta || {})) ops.push(["meta", id, v, false]);
  await A.store.batch(ops); toast("복원했어요");
}

// ---------- 지우기 ----------
ACTS.wipe = async el => {
  const all = el.dataset.v === "all";
  if (!(await confirmDlg(all ? "명단·농장·깃발·조사 응답·제출 기록을 모두 지울까요?\n되돌릴 수 없어요. 먼저 백업을 받아 두는 걸 권해요." : "예시 데이터를 모두 지울까요?", "지우기", true))) return;
  const ops = [];
  for (const col of ["members", "farms", "flags", "reports", "attendResp", "osirisVotes"]) for (const id of Object.keys(S[col] || {})) ops.push([col, id, null]);
  for (const id of ["attendCfg", "attendAgg", "osiris", "osirisAgg", "swarm", "war"]) if (S.meta[id]) ops.push(["meta", id, null]);
  ops.push(["meta", "settings", { kvkName: "", sample: false, dataAt: null, baseAt: null, exchangeAt: null, farmAt: null, source: "", sourceUrl: "", ...(all ? { goalMerit: 0 } : {}) }]);
  await A.store.batch(ops); UI.ad = null; UI.sub = null; UI.ov = null; toast("지웠어요");
};

// ---------- 예시 데이터 ----------
function rng(seed) { let s = seed; return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const NAMES = ["청월", "Nova", "흑룡", "Aria", "달그림자", "Kairos", "은하수", "Bluefang", "소나기", "Orion", "하늘바다", "Valkyr", "불꽃여우", "Zenith", "철갑", "Lumen", "새벽별", "Rook", "붉은매", "Echo", "고요", "Titan", "바람결", "Sable", "한밤", "Draco", "은빛늑대", "Mirage", "태산", "Pyre", "설화", "Nimbus"];
const CMDS = { cav: ["수부타이", "아틸라", "윌리엄 마셜", "다비트 4세", "헥토르"], inf: ["스키피오 아이밀리아누스", "이바르", "카를 마르텔", "고르곤", "도쿠가와 이에야스", "셀림 1세"], arc: ["샤푸르 1세", "아슈르바니팔", "최영", "라그나르 로드브로크", "하얌 우룩"] };
ACTS.loadSample = async () => {
  if (A.store.mode !== "local" && !A.admin) return;
  if (mlist().length) return toast("명단이 비어 있을 때만 넣을 수 있어요");
  const R = rng(1365), ri = (a, b) => Math.round(a + R() * (b - a)), pick = a => a[Math.floor(R() * a.length)];
  const ops = [], t0 = Date.now(), members = [];
  NAMES.forEach((name, i) => {
    const gid = String(ri(31000000, 160000000)), kpBase = ri(3, 24) * 1e9 + ri(0, 9e8), g = i === 30 || i === 31 ? 0 : ri(4e7, 1.1e9);
    const roles = []; if (i % 5 === 0) roles.push("임원"); if (i % 3 === 0) roles.push("집결장"); if (i % 3 === 0 || i % 7 === 1) roles.push("수성장"); if (i % 2 === 1 || i > 24) roles.push("필드"); if (i === 13) roles.push("주유계정");
    const combat = {}; let cm = "";
    if (roles.includes("집결장") || roles.includes("수성장")) { const u = ["cav", "inf", "arc"][Math.floor(i / 3) % 3]; combat[u] = { atk: roles.includes("집결장") ? (i % 2 ? "main" : "sub") : (R() > .5 ? "ok" : null), def: roles.includes("수성장") ? (i % 4 < 2 ? "main" : "sub") : null };
      if (R() > .5) { const u2 = ["inf", "arc", "cav"][i % 3]; combat[u2] = { atk: null, def: R() > .5 ? "sub" : "ok" }; }
      if (i % 4 !== 3) cm = CMDS[u].filter(() => R() > .35).join(", ") || CMDS[u][0]; }
    const t5b = ri(5e6, 4e7), t4b = ri(1e7, 6e7), db = ri(1e6, 8e6);
    const m = { gid, name, status: i === 29 || i === 22 || i === 17 ? "hold" : "active", roles, power: ri(7e7, 1.65e8), kp: kpBase + g, kpBase, exchange: i < 30 ? +(0.4 + R() * 2.9).toFixed(2) : null,
      t5Base: t5b, t5: t5b + Math.round(g * .0006), t4Base: t4b, t4: t4b + Math.round(g * .0003), deadBase: db, dead: db + ri(5e4, 8e5), merit: ri(1e6, 1.25e7), kpAt: new Date(t0 - 5 * 3600e3).toISOString(),
      combat, commanders: cm, leadership: i === 6, war: i % 4 === 0 ? "tp" : i === 9 ? null : "field", swarm: i < 4 ? ri(1, 3) : 0 };
    members.push(m); ops.push(["members", gid, m]);
  });
  let fi = 0; for (const m of members) { const n = m.name === "Pyre" ? 0 : ri(0, 4); for (let k = 1; k <= n; k++) { const fid = String(ri(3e7, 2e8)); ops.push(["farms", fid, { fid, name: R() > .3 ? `${m.name} F${k}` : `${m.name}농장${k}`, power: ri(2e7, 6.5e7), main: m.gid, auto: R() > .4, stay: pick(["", "", "ok", "illegal"]), pass: pick(["", "yes", "no"]), match: pick(["", "yes", "no"]), with: m.war === "tp" && k === 1 }]); fi++; } }
  for (const n of ["보급창고", "곡물상회", "Bank 01"]) { const fid = String(ri(3e7, 2e8)); ops.push(["farms", fid, { fid, name: n, power: ri(2e7, 4e7), main: "", auto: false, stay: "", pass: "", match: "" }]); }
  ops.push(["flags", "f1", { name: "1번 깃발", target: 2000000, order: 1, entries: [{ gid: members[2].gid, main: 0, alt: 4, per: 200000 }, { gid: members[11].gid, main: 0, alt: 6, per: 200000 }], updatedAt: new Date(t0 - 30 * 3600e3).toISOString() }]);
  ops.push(["flags", "f2", { name: "2번 깃발", target: 1500000, order: 2, entries: [{ gid: members[5].gid, main: 1, alt: 2, per: 180000 }], updatedAt: new Date(t0 - 26 * 3600e3).toISOString() }]);
  // 참전 시간 조사
  const d = new Date(t0 + 9 * 3600e3); d.setUTCDate(d.getUTCDate() + ((6 - d.getUTCDay() + 7) % 7 || 7)); d.setUTCHours(6, 0, 0, 0);
  const start = new Date(d.getTime() - 9 * 3600e3).toISOString(), sid = "sample-attend";
  const agg = { sid, n: 0, cannot: 0, gids: {}, slots: {} };
  members.filter(m => m.status === "active").slice(0, 16).forEach((m, k) => {
    const slots = {}, cannot = k === 15; if (!cannot) { const a = ri(0, 10), b = a + ri(6, 20); for (let i = a; i < Math.min(48, b); i++) slots[i] = R() > .85 ? "p" : "d"; if (R() > .5) for (let i = 24 + ri(4, 10); i < 24 + ri(14, 22); i++) slots[i] = "d"; }
    const resp = { sid, gid: m.gid, slots, cannot, at: new Date(t0 - ri(1, 40) * 3600e3).toISOString() }; applyAttend(agg, resp, 1); ops.push(["attendResp", "sample-" + k, resp]); });
  agg.at = new Date(t0 - 2 * 3600e3).toISOString();
  ops.push(["meta", "attendCfg", { sid, title: "참전 시간 조사", target: "전원 대상", start, days: 2, open: true, createdAt: now() }, false], ["meta", "attendAgg", agg, false]);
  // 오시리스
  const cands = [0, 1, 2].map(k => new Date(Date.parse(start) + (39 + k * 24) * 3600e3).toISOString()), rid = "sample-osiris", oagg = { rid, n: 0, gids: {}, picks: {} };
  members.slice(0, 11).forEach((m, k) => { const v = { rid, gid: m.gid, picks: [0, 1, 2].filter(() => R() > .4), at: now() }; applyOsiris(oagg, v, 1); ops.push(["osirisVotes", "sample-" + k, v]); });
  ops.push(["meta", "osiris", { rid, open: true, title: "오시리스 리그 (예시)", camp: "SET", candidates: cands, assign: { D1: { retake: members[0].gid, defend: members[3].gid, rally: members[6].gid, fuel: members[13].gid }, D3: { defend: members[9].gid }, C: { retake: members[12].gid } }, updatedAt: now() }, false], ["meta", "osirisAgg", oagg, false]);
  ops.push(["meta", "swarm", { target: "적 2번 깃발", note: "보병: 스키피오 + 카를 마르텔\n기마: 수부타이 + 아틸라\n궁병: 샤푸르 1세 + 아슈르바니팔", noteAt: now() }], ["meta", "war", { updatedAt: new Date(t0 - 50 * 3600e3).toISOString() }]);
  ops.push(["reports", "sample-r1", { uid: "sample-u1", gid: members[4].gid, power: members[4].power + 1200000, kp: members[4].kp + 85000000, merit: members[4].merit + 400000, status: "pending", at: new Date(t0 - 3600e3).toISOString(), note: "어제 밤 전투 후 기록" }]);
  ops.push(["reports", "sample-r2", { uid: "sample-u2", gid: members[8].gid, t5: members[8].t5 + 52000, t4: members[8].t4 + 31000, dead: members[8].dead + 40000, status: "pending", at: new Date(t0 - 1800e3).toISOString() }]);
  ops.push(["meta", "settings", { kvkName: "KvK 시즌 (예시)", goalMerit: 8000000, source: "ProKingdoms", sourceUrl: "https://prokingdoms.com/", dataAt: new Date(t0 - 3 * 3600e3).toISOString(), baseAt: new Date(t0 - 4 * 86400e3).toISOString(), exchangeAt: new Date(t0 - 6 * 3600e3).toISOString(), farmAt: new Date(t0 - 3 * 3600e3).toISOString(), sample: true }]);
  await A.store.batch(ops); toast(`예시 멤버 ${members.length}명, 농장 ${fi + 3}개를 넣었어요`);
};
