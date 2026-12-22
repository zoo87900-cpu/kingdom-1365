// 한국어 / English 전환
// 화면에 그려진 한글 문구를 번역 사전으로 바꿔요. 닉네임(.nt)과 입력칸은 건드리지 않아요.
const KEY = "kd-lang";
const qs = new URLSearchParams(location.search).get("lang");
export let LANG = (qs === "en" || qs === "ko") ? qs : (() => { try { return localStorage.getItem(KEY) || "ko"; } catch { return "ko"; } })();
if (qs) try { localStorage.setItem(KEY, qs); } catch { }

// ---- 템플릿 문장 (숫자·이름이 들어가는 것) ----
const RULES = [
  [/^(.+) 을\(를\) 명단에서 삭제할까요\?\n연결된 농장은 미연결로 바뀌어요\.$/s, "Remove $1 from the roster?\nLinked farms will become unlinked."],
  [/^(.+) 을\(를\) 삭제할까요\?$/s, "Delete $1?"],
  [/^(.+) 농장을 삭제할까요\?$/s, "Delete farm $1?"],
  [/^복사할 수 없어요: (.*)$/s, "Couldn't copy: $1"],
  [/^(.+) · 조 배정$/, "$1 · Group"],
  [/^(.+) · 공수성$/, "$1 · Siege / Garrison"],
  [/^(.+) · 스웜 출전$/, "$1 · Swarm"],
  [/^갱신 (\d+)명, 새로 추가 (\d+)명을 적용할까요\?$/, "Apply? Update $1 · Add $2 new"],
  [/^예시 멤버 (\d+)명, 농장 (\d+)개를 넣었어요$/, "Added $1 sample members and $2 farms"],
  [/^농장 (\d+)개를 넣었어요 \(자동 연결 (\d+)개, 건너뜀 (\d+)줄\)$/, "Added $1 farms ($2 auto-linked, $3 lines skipped)"],
  [/^(\d+)개를 연결했어요$/, "Linked $1 farms"],
  [/^백업\((.*)\)으로 명단 (\d+)명, 농장 (\d+)개를 되돌릴까요\?\n같은 ID는 백업 값으로 덮어써요\.$/s, "Restore $2 members and $3 farms from the backup ($1)?\nExisting IDs will be overwritten."],
  [/^(.+)\(보류\)$/, "$1(on hold)"],
  [/^숫자를 읽지 못했어요: (.*)$/s, "Couldn't read: $1"],
  [/^마지막 제출 (.*)$/, "Last submitted $1"],
  [/^예: ([\d.,]+[KMB]?)$/, "e.g. $1"],
];
// 문장 안 어디서든 바꾸는 패턴 (사전보다 먼저)
const INLINE = [
  [/^수정 (\d{4}|—)/, "Updated $1"],
  [/적 (\d+)번 깃발/g, "Enemy flag $1"],
  [/(\d+)위$/g, "#$1"],
  [/(\d+)일 \((\d+)/g, "$1 day ($2"],
  [/\(명단에 없는 ID (\d+)개 — 넣으려면 "새 멤버로 추가"를 켜 주세요\)/g, '($1 IDs are not on the roster — turn on "Add missing IDs as new members")'],
  [/전투력 (\S+) 이상 · 닉네임 자동 연결 (\d+)개/g, "Power $1+ · $2 auto-linked by name"],
  [/전투력 (\S+) 미만은 건너뛰어요/g, "rows below $1 power are skipped"],
  [/([\d,]+) 부족 · (\d+)%/g, "$1 short · $2%"],
  [/농장 (\d+)개 동행/g, "with $1 farms"],
  [/주캐 (\d+)개/g, "$1 main"], [/부캐 (\d+)개/g, "$1 alts"],
  [/주캐 (\d+)(?!\d)/g, "Main $1"], [/부캐 (\d+)(?!\d)/g, "Alt $1"],
  [/전용 (\d+)부대/g, "$1 swarm troops"],
  [/전용 부대 (\d+)개/g, "$1 swarm troops"],
  [/총 (\d+)시간/g, "Total $1h"],
  [/(\d+)\/(\d+)명/g, "$1/$2"],
  [/(\d+)일차/g, "Day $1"],
  [/(\d[\d.,]*)일(?=$|\s)/g, "$1d"],
  [/(\d+)번 깃발/g, "Flag $1"],
  [/(\d{1,2})시(?!간)/g, "$1:00"],
  [/(\d[\d,]*)\s?시간/g, "$1h"],
  [/(\d[\d,]*)\s?부대/g, "$1 troops"],
  [/(\d[\d,]*)\s?줄/g, "$1 lines"],
  [/(\d[\d,]*)\s?계정/g, "$1 accounts"],
  [/([\d.]+)배/g, "$1×"],
  [/([\d.,]+[KMB]?) 이상/g, "$1+"],
  [/(\d[\d,]*)\s?명/g, "$1"], [/(\d[\d,]*)\s?개/g, "$1"], [/(\d[\d,]*)\s?건/g, "$1"],
  [/\((월|화|수|목|금|토|일)\)/g, (_, d) => "(" + { 월: "Mon", 화: "Tue", 수: "Wed", 목: "Thu", 금: "Fri", 토: "Sat", 일: "Sun" }[d] + ")"],
  [/(^|[\s·(])탑(?=[\s·)]|$)/g, "$1Top"],
  [/(^|[\s·(])시(?=$)/g, "$1h"],
];
// ---- 사전 (긴 것부터 바꿔요) ----
const DICT = {
  // 공통 · 메뉴
  "멤버 명단": "Members", "역할 배정": "Roles", "전쟁 준비": "War Prep", "깃발조": "Flag Team", "공수성": "Siege & Garrison", "스웜조": "Swarm Team",
  "농장 관리": "Farms", "오시리스": "Osiris", "KvK 기여도": "KvK Contribution", "관리": "Admin", "관리자 로그인": "Admin login", "로그아웃": "Log out",
  "조사 링크 복사": "Copy survey link", "불러오는 중입니다…": "Loading…", "확인": "Confirm", "취소": "Cancel", "저장": "Save", "삭제": "Delete", "닫기": "Close",
  "미리보기 모드: 데이터가 이 브라우저에만 저장돼요. 연맹원과 같이 쓰려면 README대로 Firebase를 연결해 주세요.": "Preview mode: data is saved only in this browser. Connect Firebase (see README) to share it with the alliance.",
  "예시 데이터 넣어 보기": "Try sample data",
  "예시 데이터로 보여주는 중이에요. 실제 명단을 넣으려면 관리 → \"예시 데이터 지우기\" 후 데이터 가져오기를 해 주세요.": "Showing sample data. To use the real roster: Admin → \"Clear sample data\", then Import data.",
  "Firebase 익명 로그인이 꺼져 있어요. README의 설정을 확인해 주세요.": "Firebase anonymous sign-in is off. Please check the README settings.",
  "Firebase에 연결하지 못해 미리보기 모드로 열었어요.": "Couldn't connect to Firebase, opened in preview mode.",
  "미리보기 모드에서는 비밀번호 없이 관리자 기능을 써 볼 수 있어요. Firebase를 연결하면 실제 비밀번호가 필요해요.": "In preview mode you can try admin features without a password. Once Firebase is connected a real password is required.",
  "관리자로 보기": "View as admin", "관리자 모드": "Admin mode", "관리자 비밀번호": "Admin password", "로그인": "Log in", "로그인했어요": "Logged in", "로그아웃했어요": "Logged out",
  "config.js 에 adminEmail 이 비어 있어요.": "adminEmail is empty in config.js.", "비밀번호가 맞지 않아요.": "Wrong password.",
  "관리자 로그인 후 수정": "Log in as admin to edit", "복사했어요": "Copied", "ID를 복사했어요": "ID copied", "링크를 복사했어요": "Link copied", "현황 링크를 복사했어요": "Results link copied",
  // 히어로 통계
  "활동 멤버": "Active members", "총 전투력": "Total power", "평균 전투력": "Avg. power", "총 킬포인트": "Total kill points", "평균 킬포인트": "Avg. kill points", "배정 완료": "Assigned", "미배정": "Unassigned", "동행 농장": "Escort farms",
  "깃발": "Flags", "편성 완료": "Complete", "현재 부대": "Troops", "후보": "Candidates", "병종 확인": "Troop type known", "배정 인원": "Assigned",
  "대상": "Eligible", "출전": "Deployed", "전용 부대": "Swarm troops", "전체 농장": "All farms", "메인 연결": "Linked", "미연결": "Unlinked",
  "진행 상태": "Status", "응답": "Responses", "후보 시간": "Candidate times", "진행": "Open", "대기": "Idle", "총 시즌 공훈": "Total season merit",
  "공훈 목표 달성": "Merit goal reached", "처치 증가": "Kill gain", "검토 대기": "Pending review", "명단": "Roster", "명단 갱신": "Roster updated",
  // 멤버 명단
  "활동": "Active", "보류": "On hold", "닉네임 또는 ID 검색": "Search name or ID", "전체 역할": "All roles", "멤버 추가": "Add member",
  "이번 KvK 증가 KP": "KP gained this KvK", "KvK 첫 기록 대비": "vs. first KvK record", "전체 명단": "full roster", "증가 순위": "KP gain ranking",
  "교환비 순위": "Trade ratio ranking", "교환비": "Trade ratio", "탱킹 비율의 역수 · 50%는 2.00배": "Inverse of tanking ratio · 50% = 2.00×",
  "순위": "Rank", "멤버 ID": "Member ID", "멤버": "Member", "전투력": "Power", "증가 KP": "KP gain", "누적 KP": "Total KP", "역할": "Roles",
  "아직 명단이 없어요. 관리자가 \"관리 → 데이터 가져오기\"로 넣을 수 있어요.": "No roster yet. An admin can add it via \"Admin → Import data\".",
  "조건에 맞는 멤버가 없어요": "No matching members", "전투력 · KP 출처": "Power · KP source", "관리자 입력": "entered by admin",
  "멤버 정보": "Member info", "KP 기록": "KP recorded", "시즌 공훈": "Season merit", "상태": "Status", "농장": "Farms",
  "멤버 수정": "Edit member", "닉네임": "Name", "KvK 시작 KP (기준)": "KP at KvK start (baseline)", "교환비 (배)": "Trade ratio (×)",
  "T5 처치 (누적)": "T5 kills (total)", "T5 처치 기준": "T5 kills baseline", "T4 처치 (누적)": "T4 kills (total)", "T4 처치 기준": "T4 kills baseline",
  "전사 (누적)": "Dead (total)", "전사 기준": "Dead baseline",
  "기준 값은 KvK가 시작될 때의 숫자예요. 비워 두면 처음 기록한 값이 기준이 돼요.": "Baselines are the numbers at the start of KvK. If left empty, the first recorded value is used.",
  "멤버 ID와 닉네임을 넣어 주세요": "Enter member ID and name", "이미 있는 ID예요": "That ID already exists", "저장했어요": "Saved", "삭제했어요": "Deleted",
  // 역할
  "임원": "Officer", "집결장": "Rally lead", "수성장": "Garrison lead", "필드": "Field", "주유계정": "Feeder", "공수성 연동": "linked to Siege & Garrison",
  "멤버를 누르면 역할을 바꿀 수 있어요.": "Tap a member to change roles.", "배정된 멤버가 없어요": "No members assigned",
  // 전쟁 준비
  "참전 시간 조사": "Attendance survey", "시간별 인원 보기": "View hourly headcount", "증가 KP 순위": "KP gain ranking", "요새 드롭": "Fort drop",
  "랜덤 TP조": "Random TP Team", "필드조": "Field Team", "깃발 건설조": "Flag Build Team", "깃발 호위조": "Flag Guard Team",
  "랜덤 TP로 요새 드롭 지점 근처에 자리를 잡고 좌표를 공유합니다. 동행 농장이 있으면 함께 이동합니다.": "Random-teleport near the fort drop point and share coordinates. Escort farms move along.",
  "요새 주변에서 적 부대를 견제하고 아군이 이동할 길을 확보합니다. 건설에 참여하지 않고 필드에 집중합니다.": "Harass enemy troops around the fort and secure paths for allies. Focus on the field, not building.",
  "지정된 순서대로 깃발에 건설 부대를 보냅니다. 완공되면 다음 깃발로 이동합니다.": "Send builders to flags in the set order. Move to the next flag once complete.",
  "건설 중인 깃발 주변을 지키고, 건설 부대를 공격하는 적을 차단합니다. 다음 깃발까지 건설조와 함께 이동합니다.": "Guard flags under construction and block enemies attacking builders. Move with the build team to the next flag.",
  "배정된 멤버가 없습니다.": "No members assigned.", "모두 배정됐어요.": "Everyone is assigned.", "단독 이동": "Solo", "작전 수정": "Plan updated",
  "멤버를 누르면 조를 바꿀 수 있어요. 동행 농장은 농장 관리에서 표시해요.": "Tap a member to change the group. Mark escort farms in Farms.", "배정했어요": "Assigned",
  // 깃발조
  "아직 깃발 편성이 없어요.": "No flag teams yet.", "깃발 추가": "Add flag", "깃발 수정": "Edit flag", "편성 중": "In progress", "담당자": "Assigned",
  "주캐": "Main", "부캐": "Alt", "부캐만 출전": "alts only", "부대 편성": "Troop lineup", "편성 추가": "Add lineup", "수정": "Edit", "편성 수정": "Edit lineup",
  "편성된 부대가 없어요.": "No troops assigned.", "깃발조 수정": "Flag team updated", "이름": "Name", "목표 병력": "Target troops", "순서": "Order",
  "멤버 선택": "Select member", "주캐 부대 수": "Main troops", "부캐 부대 수": "Alt troops", "부대당 병력": "Troops per march", "빼기": "Remove", "멤버를 골라 주세요": "Pick a member",
  // 공수성
  "병종별 공수성장": "Siege & garrison leads by troop type", "공성·수성별 메인 및 서브": "Main and sub for siege and garrison", "공성": "Siege", "수성": "Garrison",
  "기마": "Cavalry", "보병": "Infantry", "궁병": "Archer", "메인": "Main", "서브": "Sub", "가능": "Able", "공수성 멤버": "Siege & garrison members",
  "닉네임 · ID · 사령관 검색": "Search name · ID · commander", "전체 병종": "All troop types", "리더십": "Leadership", "확인 대기": "Unconfirmed",
  "사령관": "Commanders", "사령관 조사 대기": "Commanders not surveyed", "— 는 미확인 항목입니다.": "— means not confirmed yet.",
  "카드를 누르면 병종과 사령관을 입력할 수 있어요.": "Tap a card to enter troop types and commanders.", "미확인": "Unconfirmed",
  "역할 배정에서 집결장·수성장을 정하면 여기에 후보로 나와요.": "Members with Rally/Garrison lead roles appear here as candidates.",
  "리더십 사령관 운용 가능": "Can run leadership commanders", "사령관 (쉼표로 구분, 각성한 사령관 등)": "Commanders (comma-separated, e.g. awakened ones)",
  // 스웜조
  "공격할 깃발 미지정": "No target flag set", "공격할 깃발": "Target flag", "지정된 깃발을 스웜 전용 부대로 동시에 공격합니다.": "Attack the target flag at the same time with dedicated swarm troops.",
  "스웜 사령관 조합": "Swarm commander pairs", "아직 정한 조합이 없어요.": "No pairs set yet.", "출전 명단": "Deployed", "아직 출전 부대가 없습니다.": "No troops deployed yet.",
  "편성 대기": "Waiting", "대상 멤버가 없어요.": "No eligible members.", "스웜조 설정": "Swarm settings", "대상 최소 전투력": "Minimum power",
  "스웜 사령관 조합 메모": "Swarm commander notes", "스웜 전용 부대 수 (0이면 대기)": "Swarm troops (0 = waiting)", "설정": "Settings",
  // 농장
  "농장 또는 메인 검색": "Search farm or main", "전체 메인": "All mains", "연결 완료": "Linked", "체류 상태": "Residency", "휴가증": "Leave pass", "매칭": "Matching",
  "필터 초기화": "Reset filters", "농장 추가": "Add farm", "자동 연결": "auto-linked", "동행": "Escort", "정상": "OK", "불법체류자": "Illegal resident",
  "발급": "Issued", "미발급": "Not issued", "매칭 완료": "Matched", "미매칭": "Not matched", "갱신": "Updated",
  "조건에 맞는 농장이 없어요": "No matching farms", "아직 등록된 농장이 없어요. 관리 → 농장 가져오기로 한 번에 넣을 수 있어요.": "No farms yet. Use Admin → Import farms to add them at once.",
  "농장 수정": "Edit farm", "농장 ID": "Farm ID", "농장 닉네임": "Farm name", "메인 계정": "Main account", "요새 드롭 때 메인과 동행": "Escort the main on fort drop",
  "농장 ID와 닉네임을 넣어 주세요": "Enter farm ID and name", "표시": "shown",
  // 오시리스
  "열린 회차가 없습니다.": "No open round.", "전장 미리보기 · 진영을 고른 뒤 거점을 눌러 보세요.": "Battlefield preview · pick a side and tap a building.",
  "참여 가능 시간 응답하기": "Answer available times", "후보 시간이 아직 없어요.": "No candidate times yet.", "개인별 응답은 공개되지 않아요.": "Individual answers are not shown.",
  "우리 진영": "Our side", "상대 진영": "Enemy side", "회차 설정": "Round settings", "아군": "Ally", "상대": "Enemy", "중앙": "Center", "바텀": "Bottom",
  "사막의 제단": "Desert Altar", "하늘의 제단": "Sky Altar", "생명의 사원": "Temple of Life", "전쟁의 사원": "Temple of War", "오벨리스크": "Obelisk",
  "전초기지": "Outpost", "오시리스의 관": "Ark of Osiris", "아누비스의 제단": "Altar of Anubis", "거점": "buildings", "D 수성 · A 공성": "D defend · A attack",
  "임무 배정됨": "Assigned", "배치도는 대략적인 위치를 나타낸 그림이에요.": "The map shows approximate positions.", "거점 정보": "Building info", "거점 선택": "Select building",
  "탈환 공성장": "Retake rally lead", "집결 탑승": "Rally joiners", "수성 주유": "Garrison feeder", "거점별 임무": "Tasks by building",
  "오시리스 회차 설정": "Osiris round settings", "회차 이름": "Round name", "예: 12월 4주차 오시리스": "e.g. Osiris week 4 of December",
  "SET · 세트": "SET", "ISET · 이세트": "ISET", "후보 시간 (한 줄에 하나, 한국시간 \"2026-12-27 21:00\" 형식)": "Candidate times (one per line, KST, format \"2026-12-27 21:00\")",
  "\"새 회차로 열기\"를 누르면 응답이 처음부터 다시 모여요. \"저장\"은 응답을 유지해요.": "\"Open new round\" restarts answers. \"Save\" keeps them.",
  "회차 닫기": "Close round", "새 회차로 열기": "Open new round", "시간 형식을 확인해 주세요 (예: 2026-12-27 21:00)": "Check the time format (e.g. 2026-12-27 21:00)",
  "오시리스 회차": "Osiris round", "오시리스 참여 응답": "Osiris availability", "참여할 수 있는 시간을 모두 골라 주세요.": "Pick every time you can join.",
  "지금 열린 회차가 없어요.": "No round is open right now.", "시간 고르기": "Pick times", "응답 제출": "Submit", "응답을 제출했어요": "Submitted", "제출하지 못했어요": "Couldn't submit",
  "로그인 없이 응답해요. 수정할 때도 같은 기기와 브라우저를 사용해 주세요.": "No login needed. To edit later, use the same device and browser.",
  // 기여도
  "1인 공훈 목표": "Merit goal per member", "미설정": "Not set", "관리 → 시즌 설정에서 정해요": "Set it in Admin → Season settings", "달성": "Reached", "미달": "Below",
  "처치 증가 (T4+T5)": "Kill gain (T4+T5)", "전사 증가": "Dead gain", "관리에서 승인하기": "Approve in Admin", "관리자가 승인하면 반영돼요": "Applied after admin approval",
  "내 기록 제출": "Submit my stats", "내 기록 제출하기": "Submit my stats",
  "본인 프로필을 고르고 게임 화면의 숫자를 넣으면, 관리자가 확인한 뒤 반영돼요. 로그인은 필요 없어요.": "Pick your profile and enter the numbers from the game. An admin checks them before they count. No login needed.",
  "반영됨": "Applied", "반려됨": "Rejected", "공훈 목표 미달": "Below merit goal", "목표": "Goal", "부족": "short", "개인별 기여 순위": "Contribution ranking",
  "CSV 받기": "Download CSV", "달성률": "Progress", "T5 처치": "T5 kills", "T4 처치": "T4 kills", "총 처치": "Total kills", "전사": "Dead",
  "아직 기록이 없어요": "No records yet", "처치·전사는 KvK 첫 기록 대비 증가분이에요. 공훈은 최근 기록 값이에요.": "Kills and dead are gains since the first KvK record. Merit is the latest value.",
  "기준": "as of", "공훈 기록": "merit recorded",
  // 참전 시간
  "전원 대상": "All members", "응답 현황": "Responses", "내 시간 입력": "Enter my times", "시간별 인원": "Hourly headcount", "전쟁 준비로 돌아가기": "Back to War Prep",
  "진행 중인 참전 시간 조사가 없어요.": "No attendance survey is running.", "관리에서 조사 만들기": "Create one in Admin", "조사가 마감됐어요. 결과만 볼 수 있어요.": "The survey is closed. Results only.",
  "내 프로필 선택": "Select your profile", "닉네임과 ID를 확인하고 본인 프로필을 눌러 주세요.": "Check the name and ID, then tap your own profile.",
  "응답 완료": "Answered", "시간 입력": "Enter times", "검색 결과가 없어요": "No results", "아직 명단이 없어요. 관리자에게 문의해 주세요.": "No roster yet. Please ask an admin.",
  "첫 응답은 로그인 없이 등록합니다. 수정할 때도 같은 기기와 브라우저를 사용해 주세요.": "No login needed for your first answer. To edit later, use the same device and browser.",
  "프로필 변경": "Change profile", "직접 플레이": "Playing myself", "파일럿": "Pilot", "지우기": "Erase", "입력 방식": "Input mode",
  "방식을 고른 뒤 시간을 누르거나 가로로 드래그하세요. 한 칸은 1시간입니다. 파일럿은 다른 사람이 대신 접속하는 시간이에요.": "Pick a mode, then tap or drag across the hours. Each cell is 1 hour. Pilot means someone else plays your account.",
  "오전": "Morning", "오후": "Afternoon", "저녁": "Evening", "새벽": "Late night", "선택한 시간": "Selected times", "전체 지우기": "Clear all",
  "참여할 시간을 선택해 주세요.": "Select the hours you can join.", "이번 전쟁에 참여하지 않는 것으로 제출해요.": "You will submit as not joining this war.",
  "이번 전쟁에 참여할 수 없습니다": "I can't join this war", "제출 후에도 이 브라우저에서 수정할 수 있습니다. 시간별 인원 차트에는 합계만 공개됩니다.": "You can edit later in this browser. The hourly chart shows totals only.",
  "직접": "Direct", "미참여": "not joining", "응답을 제출했어요. 고마워요!": "Submitted. Thank you!", "제출하지 못했어요. 잠시 후 다시 해 주세요.": "Couldn't submit. Please try again shortly.",
  "시간별 예상 인원": "Expected headcount by hour", "신청한 시간 기준입니다. 막대를 누르면 방식별 인원을 볼 수 있습니다.": "Based on submitted times. Tap a bar to see the breakdown.",
  "현황 새로고침": "Refresh", "현황 공유": "Share results", "참여 예정": "Joining", "최대 인원": "Peak", "최다 참여 시간": "Busiest hour",
  "단위 · 명 / 한국시간": "Unit · people / KST", "마지막 응답 변경": "Last answer", "· 개인별 시간은 공개되지 않습니다.": "· Individual times are not shown.",
  "내 시간 입력하기": "Enter my times", "최신 현황이에요": "Up to date", "한국시간(KST)": "KST", "한국시간": "KST", "조사가 마감됐어요": "The survey is closed",
  // 기록 제출
  "KvK 기록 제출": "Submit KvK stats", "게임 화면의 숫자를 그대로 넣어 주세요. 관리자가 확인한 뒤 대시보드에 반영돼요.": "Enter the numbers exactly as shown in the game. An admin checks them before they appear.",
  "로그인 없이 제출해요. 같은 기기와 브라우저에서 내 제출 상태를 볼 수 있어요.": "No login needed. You can see your submission status on the same device and browser.",
  "기록 입력": "Enter stats", "반려됨 · 다시 제출": "Rejected · submit again", "처치 점수 (누적 KP)": "Kill points (total KP)", "T5 처치 수": "T5 kills", "T4 처치 수": "T4 kills",
  "총독 프로필": "Governor profile", "총독 프로필 > 상세 정보": "Governor profile > More info", "처치 데이터 (누적)": "Kill data (total)", "상세 정보 > 전사 (누적)": "More info > Dead (total)",
  "KvK 공훈 화면": "KvK merit screen", "메모 (선택)": "Note (optional)", "예: 부캐 포함 아님": "e.g. alts not included",
  "처치 수·전사·처치 점수는 계정 누적값을 그대로 넣으면 돼요. KvK 첫 기록과 비교해서 이번 KvK 증가분을 자동으로 계산해요.": "Enter kills, dead and kill points as account totals. The KvK gain is calculated against your first KvK record.",
  "제출하기": "Submit", "숫자를 하나 이상 넣어 주세요": "Enter at least one number", "제출했어요. 관리자 확인 후 반영돼요.": "Submitted. It will count after admin review.",
  // 관리
  "제출 검토": "Review", "데이터 가져오기": "Import data", "농장 가져오기": "Import farms", "KvK 기준": "KvK baseline", "시즌 설정": "Season settings", "백업": "Backup", "예시 데이터": "Sample data",
  "관리 메뉴": "Admin menu", "기록 제출 검토": "Submitted stats review", "반려": "Reject", "승인": "Approve", "메모": "Note",
  "검토할 제출이 없어요. 연맹원에게": "Nothing to review. Tell members about", "KvK 기여도 → 내 기록 제출하기": "KvK Contribution → Submit my stats", "링크를 알려 주세요:": "link:",
  "제출 링크 복사": "Copy submit link", "데이터 가져오기 (전투력 · KP · 처치 · 공훈)": "Import data (power · KP · kills · merit)",
  "ProKingdoms·엑셀·구글 시트에서 표를 복사해 붙여넣으세요. 첫 줄이 제목이면 열을 자동으로 알아봐요 (ID, 닉네임, 전투력, KP, KP 증가, T4, T5, 전사, 공훈, 교환비). 제목이 없으면": "Copy a table from ProKingdoms, Excel or Google Sheets and paste it. If the first row is a header, columns are detected automatically (ID, name, power, KP, KP gain, T4, T5, dead, merit, trade ratio). Without a header it reads",
  "ID · 닉네임 · 전투력 · KP": "ID · name · power · KP", "순서로 읽어요.": "in that order.", "명단에 없는 ID는 새 멤버로 추가": "Add missing IDs as new members", "명단 갱신 시각을 지금으로": "Set roster update time to now",
  "KvK 사전 조사 (자원·가속)": "KvK pre-survey (resources · speedups)", "KvK 사전 조사": "KvK Pre-survey",
  "KvK 시작 전에 자원과 가속 보유량을 알려 주세요.": "Before KvK starts, tell us your resources and speedups.",
  "닉네임과 ID를 확인하고 본인 프로필을 눌러 주세요. 부캐·농장도 각각 입력할 수 있어요.": "Check the name and ID, then tap your profile. Alts and farms can be entered separately.",
  "보유량 입력 ›": "Enter amounts ›",
  "로그인 없이 입력해요. 수정할 때도 같은 기기와 브라우저를 사용해 주세요. 입력한 숫자는 관리자만 볼 수 있어요.": "No login needed. Use the same device and browser to edit later. Only admins can see your numbers.",
  "자원 보유량": "Resources", "가속 보유량": "Speedups",
  "가방(아이템) 속 자원 + 도시에 있는 자원을 합친 값이에요. 1.2B, 350M, 35억 2000만처럼 써도 돼요.": "Resource items in your bag plus resources in your city. You can type 1.2B, 350M and so on.",
  "아이템 → 가속에 보이는 합계를 일 단위로 넣어 주세요. 소수로 써도 되고, 일·시간으로 써도 돼요.": "Enter the totals from Items → Speedups, in days. Decimals (152.5) or days and hours (152d 4h) both work.",
  "옥수수 (식량)": "Corn (food)", 
  "일반 가속 (일)": "Universal (days)", "건설 가속 (일)": "Building (days)", "연구 가속 (일)": "Research (days)", "훈련 가속 (일)": "Training (days)", "치료 가속 (일)": "Healing (days)",
  "예: 금 상자 미개봉 포함": "e.g. includes unopened gold chests", "입력한 숫자는 관리자만 볼 수 있어요.": "Only admins can see your numbers.",
  "조사가 마감됐어요.": "This survey is closed.", "입력하기": "Enter", "전체 현황 (관리자)": "All responses (admin)",
  "옥수수 (식량) 합계": "Corn total", "목재 합계": "Wood total", "석재 합계": "Stone total", "금 합계": "Gold total", "일반 가속 합계": "Universal speedups total",
  "개인별 보유 현황": "Holdings by member", "자원 합계": "Resources total", 
  "아직 응답이 없어요.": "No responses yet.", "미응답": "Not answered", "모두 응답했어요.": "Everyone has answered.",
  "제출했어요. 고마워요!": "Submitted. Thank you!", "조사 링크를 복사했어요": "Survey link copied", "전체 현황 보기": "View all responses", "제목 저장": "Save title",
  "개인별 숫자는 관리자만 볼 수 있고, 연맹원에게는 응답 인원만 보여요. 새 조사를 시작하면 이전 응답은 현황에서 빠져요 (지워지지는 않아요).": "Only admins see individual numbers; members only see how many have answered. Starting a new survey removes earlier answers from the results (they are not deleted).",
  "새 사전 조사를 시작할까요?\n지금까지 받은 응답은 현황에서 빠져요.": "Start a new pre-survey?\nAnswers so far will be removed from the results.", "새로 시작": "Start new", "새 조사를 시작했어요": "New survey started",
  "미리 보기": "Preview", "적용": "Apply", "파일 불러오기": "Load file", "SH2 명단 불러오기 (12/22)": "Load SH2 roster (12/22)", "SH2 연맹원 155명 넣기 (12/22 기준)": "Add 155 SH2 members (as of 12/22)", "명단 파일을 불러오지 못했어요. 새로고침 후 다시 해 주세요.": "Couldn't load the roster file. Refresh and try again.", "직책(R4·R5→임원)": "Rank (R4·R5→Officer)", "읽은 열:": "Columns read:", "제목 줄 없음": "no header row", "새로 추가": "New", "건너뜀": "Skipped", "새 멤버:": "New members:", "없음": "none",
  "KP 증가": "KP gain", "넣을 줄이 없어요. 미리 보기로 확인해 주세요.": "Nothing to import. Check with Preview.", "적용했어요": "Applied",
  "농장 ID · 닉네임 · 전투력 (· 메인 ID) 순서, 또는 제목 줄을 넣어 붙여넣으세요. 메인 ID가 없으면 닉네임이 비슷한 멤버에 자동으로 연결해요.": "Paste farm ID · name · power (· main ID), or include a header row. Without a main ID, farms are linked to members with similar names.",
  "농장 넣기": "Add farms", "미연결 농장 자동 연결 다시 하기": "Re-run auto-link for unlinked farms", "넣을 농장이 없어요": "No farms to add", "자동으로 연결할 농장을 찾지 못했어요": "No farms could be auto-linked",
  "KvK 시작 기준": "KvK start baseline", "증가 KP·처치·전사는": "KP, kill and dead gains are compared with the", "KvK 첫 기록": "first KvK record",
  "과 비교해서 계산해요. 새 KvK가 시작되면 지금 값을 기준으로 다시 잡아 주세요.": ". When a new KvK starts, reset the baseline to current values.",
  "현재 기준:": "Current baseline:", "· 기준이 있는 멤버": "· members with a baseline", "지금 값으로 기준 다시 잡기": "Reset baseline to current values",
  "모든 멤버의 KP·처치·전사 기준을 지금 값으로 바꿀까요?\n증가 KP·처치·전사가 0부터 다시 시작하고, 시즌 공훈도 비워져요.": "Reset every member's KP, kill and dead baselines to current values?\nGains restart from 0 and season merit is cleared.",
  "기준 다시 잡기": "Reset baseline", "기준을 다시 잡았어요": "Baseline reset",
  "진행 중:": "Running:", "응답 마감": "Close survey", "응답 받는 중": "accepting answers", "마감됨": "closed", "제목": "Title", "시작 (한국시간, 정시)": "Start (KST, on the hour)", "기간": "Duration",
  "새 조사 시작": "Start new survey", "제목·대상만 저장": "Save title & audience only", "다시 열기": "Reopen",
  "새 조사를 시작하면 이전 응답은 집계에서 빠져요. 시작 시각·기간을 바꾸려면 새 조사로 시작해 주세요.": "Starting a new survey drops previous answers from the totals. To change the start time or duration, start a new survey.",
  "시작 시각을 넣어 주세요": "Enter a start time", "새 조사를 시작할까요? 지금까지의 응답은 집계에서 빠져요.": "Start a new survey? Answers so far will be dropped from the totals.",
  "새 조사를 시작했어요. 조사 링크를 연맹원에게 보내 주세요.": "New survey started. Send the survey link to members.", "다시 열었어요": "Reopened", "마감했어요": "Closed",
  "KvK 이름": "KvK name", "예: 2026 겨울 KvK": "e.g. Winter 2026 KvK", "스웜 대상 최소 전투력": "Swarm minimum power", "농장 최소 전투력": "Farm minimum power",
  "데이터 출처 이름": "Data source name", "출처 링크 (https://)": "Source link (https://)", "설정 저장": "Save settings", "출처 링크는 https:// 로 시작해야 해요": "The source link must start with https://",
  "모든 기록을 파일 하나로 받아 두거나, 받아 둔 파일로 되돌릴 수 있어요.": "Download everything as one file, or restore from a saved file.", "백업 파일 받기": "Download backup", "백업에서 복원": "Restore from backup",
  "백업 파일을 읽을 수 없어요": "Couldn't read the backup file", "백업 파일 형식이 아니에요": "Not a backup file", "복원": "Restore", "복원했어요": "Restored", "날짜 없음": "no date",
  "지금 예시 데이터가 들어 있어요. 실제 명단을 넣기 전에 지워 주세요.": "Sample data is loaded. Clear it before adding the real roster.", "예시 데이터 지우기": "Clear sample data",
  "화면을 미리 보고 싶을 때 가짜 멤버 32명과 농장·깃발·조사 응답을 넣을 수 있어요.": "To preview the screens, add 32 fake members plus farms, flags and survey answers.",
  "예시 데이터 넣기": "Add sample data", "명단이 비어 있을 때만 넣을 수 있어요": "Only available when the roster is empty", "모든 기록 지우기": "Delete all records",
  "명단·농장·깃발·조사 응답·제출 기록을 모두 지울까요?\n되돌릴 수 없어요. 먼저 백업을 받아 두는 걸 권해요.": "Delete the roster, farms, flags, survey answers and submissions?\nThis can't be undone. Download a backup first.",
  "예시 데이터를 모두 지울까요?": "Delete all sample data?", "지웠어요": "Deleted", "승인해서 반영했어요": "Approved and applied", "반려했어요": "Rejected",
  "명단에 없는 ID예요. 먼저 멤버를 추가해 주세요.": "That ID isn't on the roster. Add the member first.",
  // 예시 데이터 내용
  "참전 시간 조사 ": "Attendance survey ", "오시리스 리그 (예시)": "Osiris League (sample)", "KvK 시즌 (예시)": "KvK season (sample)", "적 2번 깃발": "Enemy flag 2",
  "어제 밤 전투 후 기록": "Recorded after last night's fight", "보급창고": "Supply Depot", "곡물상회": "Grain Store",
  // 사령관 이름
  "스키피오 아이밀리아누스": "Scipio Aemilianus", "라그나르 로드브로크": "Ragnar Lodbrok", "도쿠가와 이에야스": "Tokugawa Ieyasu", "플라비우스 헤라클리우스": "Heraclius",
  "아슈르바니팔": "Ashurbanipal", "샤푸르 1세": "Shapur I", "셀림 1세": "Selim I", "다비트 4세": "David IV", "윌리엄 마셜": "William Marshal", "카를 마르텔": "Charles Martel",
  "하얌 우룩": "Hayam Wuruk", "수부타이": "Subutai", "아틸라": "Attila", "이바르": "Ivar", "고르곤": "Gorgo", "헥토르": "Hector", "최영": "Choe Yeong",
  // 남은 조각
  "· 우리 진영": "· Our side", "· 상대 진영": "· Enemy side", "· 주캐": "· Main", "· 부캐": "· Alt", "· 파일럿": "· Pilot", "· 응답": "· Responses",
  "응답 완료 ✓": "Answered ✓", "보류)": "on hold)", "총": "Total", "번 깃발": "flag", "개 표시": "shown", "미만": "below", "이상": "+",
  "부캐 4개 · 부캐만 출전": "4 alts · alts only", "공훈": "Merit", "스키피오": "Scipio", "농장ID": "FarmID", "메인ID": "MainID",
  "홈": "home", "메뉴": "Menu", "필터": "filter", "요약": "summary", "목록": "list", "복사": "copy", "바로가기": "Shortcuts", "병력": "troops", "병종": "Troop type",
  "전장": "battlefield", "배치도": "map", "검색": "search", "멤버 검색": "Search members", "예: 12월 4주차 오시리스": "e.g. Osiris, week 4 of December", "선택 안 함": "None", "KvK 공훈": "KvK merit", "KvK 시즌": "KvK season",
};
const PHRASES = Object.entries(DICT).sort((a, b) => b[0].length - a[0].length);
const SINGLE = { "명": "", "개": "", "건": "", "부대": "troops", "시": "h", "일": "", "확인": "Confirm", "옥수수": "Corn", "목재": "Wood", "석재": "Stone", "금": "Gold", "보석": "Gems", "일반": "Universal", "건설": "Building", "연구": "Research", "훈련": "Training", "치료": "Healing", "제출": "Submitted", "합계": "Total" };
const HANGUL = /[가-힣]/;

export function tr(s) {
  if (!s || !HANGUL.test(s)) return s;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0];
  let t = s.trim();
  if (t in SINGLE) return lead + SINGLE[t] + tail;
  if (t in DICT) return lead + DICT[t] + tail;
  for (const [re, rep] of RULES) if (re.test(t)) return lead + t.replace(re, rep) + tail;
  for (const [re, rep] of INLINE) t = t.replace(re, rep);
  for (const [k, v] of PHRASES) if (t.includes(k)) t = t.split(k).join(v);
  return lead + t + tail;
}

const SKIP = ".nt,.av,[data-noi18n],script,style,textarea,input";
const ASKIP = ".nt,.av,[data-noi18n]";
const ATTRS = ["placeholder", "aria-label", "title"];
let busy = false;
function walk(root) {
  if (root.nodeType === 3) { fixText(root); return; }
  if (root.nodeType !== 1) return;
  for (const a of ATTRS) setAttr(root, a);
  if (root.closest?.(SKIP)) { root.querySelectorAll?.("[placeholder],[aria-label],[title]").forEach(el => ATTRS.forEach(a => setAttr(el, a))); return; }
  if (root.tagName === "OPTION") { setOpt(root); return; }
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => n.nodeType === 1 ? (n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT });
  let n; while ((n = tw.nextNode())) fixText(n);
  root.querySelectorAll("[placeholder],[aria-label],[title],option").forEach(el => {
    if (el.tagName === "OPTION") { if (!el.closest(SKIP)) setOpt(el); }
    for (const a of ATTRS) setAttr(el, a);
  });
}
function setAttr(el, a) { if (el.closest?.(ASKIP)) return; const v = el.getAttribute?.(a); if (v && HANGUL.test(v)) { const t = tr(v); if (t !== v) el.setAttribute(a, t); } }
function setOpt(el) { const v = el.textContent; if (HANGUL.test(v)) { const t = /^\d{5,}$/.test(el.value) ? trOption(v) : tr(v); if (t !== v) el.textContent = t; } }
function trOption(t) { const s = t.trim(); if (s in DICT) return DICT[s]; let o = t; for (const [re, rep] of INLINE) o = o.replace(re, rep); return o.replace(/ \(보류\)/, " (on hold)"); }
function fixText(n) {
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  if (p.tagName === "OPTION") return;
  const v = n.nodeValue; if (HANGUL.test(v)) { const t = tr(v); if (t !== v) n.nodeValue = t; }
}
function fixTitle() { const v = document.title; if (HANGUL.test(v)) { const t = tr(v); if (t !== v) document.title = t; } }
export function translatePage() {
  if (LANG !== "en") return;
  busy = true; walk(document.body); fixTitle(); busy = false;
}

export function initI18n() {
  document.documentElement.lang = LANG;
  const box = document.getElementById("langSwitch");
  if (box) {
    box.querySelectorAll("button").forEach(b => {
      b.classList.toggle("on", b.dataset.lang === LANG);
      b.setAttribute("aria-pressed", b.dataset.lang === LANG);
      b.onclick = () => { if (b.dataset.lang === LANG) return; try { localStorage.setItem(KEY, b.dataset.lang); } catch { }
        const u = new URL(location.href); u.searchParams.delete("lang"); if (b.dataset.lang === "en") u.searchParams.set("lang", "en"); location.replace(u.toString()); };
    });
  }
  if (LANG !== "en") return;
  translatePage();
  new MutationObserver(muts => {
    if (busy) return; busy = true;
    for (const m of muts) {
      if (m.type === "characterData") fixText(m.target);
      else if (m.type === "attributes") setAttr(m.target, m.attributeName);
      else m.addedNodes.forEach(walk);
    }
    fixTitle(); busy = false;
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  new MutationObserver(fixTitle).observe(document.querySelector("title"), { childList: true, characterData: true, subtree: true });
}
