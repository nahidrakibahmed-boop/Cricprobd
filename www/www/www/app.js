const STORAGE_KEY = "crickprobd_app_state_v1";

const GRAPHICS_BUTTONS = [
  "LAST WICKET", "NEED RUN", "PARTNERSHIP", "PARTNERSHIP 2", "STRIKE BATTER",
  "PLAYER POSITION", "THIS STAGE", "LINE", "BAR", "WAGON",
  "FREE HIT", "PENDING", "OUT", "NOT OUT",
  "HAT-TRICK BALL", "P1", "P2", "P3",
  "TOURNAMENT SIX", "TOURNAMENT FOUR", "INNINGS SIX", "INNINGS FOUR",
  "CRR", "RR", "EXTRA", "TARGET", "TARGET 2", "TOSS", "TOUR NAME", "WINFIRE",
  "WEATHER", "POINT TABLE"
];

function createDefaultState() {
  return {
    theme: "psl2026", // "psl2026" | "champions"
    activeTournamentId: "t1",
    activeMatchId: "m1",
    activeGraphicKey: "MATCH SUMMARY",
    customBannerText: "LIVE ACTION FROM GROUND",
    tournaments: [
      {
        id: "t1",
        name: "Ipl",
        location: "TETLI",
        sponsor: "Rakib",
        date: "14 Dec 2026, 16:53"
      }
    ],
    matches: [
      {
        id: "m1",
        tournamentId: "t1",
        matchNo: 1,
        group: "Group A",
        team1: "TUUL",
        team2: "BUIL",
        battingTeam: "BUIL",
        bowlingTeam: "TUUL",
        totalOvers: 12,
        status: "LIVE",
        innings: 1,
        target: null,
        runs: 6,
        wickets: 0,
        legalBalls: 1,
        fours: 0,
        sixes: 1,
        extras: 0,
        thisOver: ["6"],
        striker: { name: "XDD", runs: 6, balls: 1, fours: 0, sixes: 1, out: false },
        nonStriker: { name: "GHHH", runs: 0, balls: 0, fours: 0, sixes: 0, out: false },
        bowler: { name: "GHHH", balls: 1, maidens: 0, runs: 6, wickets: 0 },
        batters: [
          { name: "XDD", runs: 6, balls: 1, fours: 0, sixes: 1, status: "batting" },
          { name: "GHHH", runs: 0, balls: 0, fours: 0, sixes: 0, status: "batting" }
        ],
        bowlers: [
          { name: "GHHH", balls: 1, maidens: 0, runs: 6, wickets: 0 }
        ],
        history: []
      }
    ]
  };
}

let appState = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn("Storage load fallback:", e);
  }
  return createDefaultState();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    const kb = Math.max(12, Math.round(new Blob([JSON.stringify(appState)]).size / 1024));
    const el = document.getElementById("storageIndicator");
    if (el) el.textContent = `Storage: ${kb} kb/300 mb`;
  } catch (e) {
    console.warn("Storage save failed:", e);
  }
}

function getActiveMatch() {
  return appState.matches.find((m) => m.id === appState.activeMatchId) || appState.matches[0];
}

function getActiveTournament() {
  return appState.tournaments.find((t) => t.id === appState.activeTournamentId) || appState.tournaments[0];
}

function formatOvers(legalBalls) {
  const overs = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${overs}.${rem}`;
}

function calcCRR(runs, legalBalls) {
  if (!legalBalls) return "0.00";
  return ((runs / legalBalls) * 6).toFixed(2);
}

/* ---------------- NAVIGATION ---------------- */
function showScreen(name) {
  ["home", "tournaments", "matches", "controller", "teams"].forEach((s) => {
    const sec = document.getElementById(`screen-${s}`);
    if (sec) sec.classList.toggle("hidden", s !== name);
  });

  ["tournaments", "matches", "teams"].forEach((n) => {
    const nav = document.getElementById(`nav-${n}`);
    if (nav) nav.classList.toggle("active", n === name);
  });

  if (name === "tournaments") renderTournaments();
  if (name === "matches") renderMatches();
  if (name === "controller") renderController();
}

function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove("hidden");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add("hidden");
}

function toggleLivePreviewModal() {
  const modal = document.getElementById("liveOverlayModal");
  if (!modal) return;
  modal.classList.toggle("hidden");
  renderBroadcastStage();
}

function toggleGraphicsDrawer(open) {
  const drawer = document.getElementById("overlayGraphicsDrawer");
  if (!drawer) return;
  drawer.classList.toggle("hidden", !open);
}

/* ---------------- THEMES ---------------- */
function selectOverlayTheme(themeKey) {
  appState.theme = themeKey;
  saveState();

  const pslCard = document.getElementById("card-theme-psl");
  const ctCard = document.getElementById("card-theme-ct");
  const pslLbl = document.getElementById("lbl-theme-psl");
  const ctLbl = document.getElementById("lbl-theme-ct");
  const tag = document.getElementById("activeThemeTag");

  if (pslCard && ctCard) {
    pslCard.classList.toggle("active", themeKey === "psl2026");
    ctCard.classList.toggle("active", themeKey === "champions");
  }
  if (pslLbl) pslLbl.textContent = themeKey === "psl2026" ? "● Selected" : "Tap to Select";
  if (ctLbl) ctLbl.textContent = themeKey === "champions" ? "● Selected" : "Tap to Select";
  if (tag) tag.textContent = themeKey === "psl2026" ? "PSL 2026" : "CHAMPIONS TROPHY";

  renderBroadcastStage();
}

function copyOverlayLink() {
  const m = getActiveMatch();
  const baseUrl = window.location.href.split("?")[0].replace(/index\.html$/i, "");
  const link = `${baseUrl}?overlay=1&match=${encodeURIComponent(m.id)}&theme=${encodeURIComponent(appState.theme)}`;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(link).catch(() => {});
  }
  alert(`Overlay Link Ready:\n${link}`);
}

/* ---------------- TOURNAMENTS & MATCHES ---------------- */
function createTournament() {
  const name = (document.getElementById("inpTourName")?.value || "").trim();
  const location = (document.getElementById("inpTourLocation")?.value || "LOCAL GROUND").trim();
  const sponsor = (document.getElementById("inpTourSponsor")?.value || "Local Sponsor").trim();
  if (!name) {
    alert("Please enter a tournament name.");
    return;
  }

  const newTour = {
    id: "t_" + Date.now(),
    name,
    location,
    sponsor,
    date: new Date().toLocaleString()
  };
  appState.tournaments.unshift(newTour);
  appState.activeTournamentId = newTour.id;
  saveState();

  document.getElementById("inpTourName").value = "";
  document.getElementById("inpTourLocation").value = "";
  document.getElementById("inpTourSponsor").value = "";
  closeModal("modal-create-tour");
  renderTournaments();
}

function deleteTournament(id) {
  if (appState.tournaments.length <= 1) {
    alert("At least one tournament is required.");
    return;
  }
  appState.tournaments = appState.tournaments.filter((t) => t.id !== id);
  if (appState.activeTournamentId === id) {
    appState.activeTournamentId = appState.tournaments[0].id;
  }
  saveState();
  renderTournaments();
}

function continueTournament(tourId) {
  appState.activeTournamentId = tourId;
  const matchForTour = appState.matches.find((m) => m.tournamentId === tourId);
  if (matchForTour) appState.activeMatchId = matchForTour.id;
  saveState();
  showScreen("matches");
}

function renderTournaments() {
  const container = document.getElementById("tournamentListContainer");
  const badge = document.getElementById("tourCountBadge");
  if (!container) return;
  if (badge) badge.textContent = `Total: ${appState.tournaments.length}`;

  container.innerHTML = appState.tournaments.map((t) => `
    <div class="list-card">
      <div class="tour-cover">
        <div class="tour-actions-top">
          <button class="icon-circle" onclick="continueTournament('${t.id}')" title="Open">✎</button>
          <button class="icon-circle" onclick="deleteTournament('${t.id}')" title="Delete">🗑</button>
        </div>
        <div>
          <div style="font-size:18px; font-weight:900;">${escapeHtml(t.name)}</div>
          <div style="font-size:11px; opacity:0.9;">📅 ${escapeHtml(t.date || "")} | 📍 ${escapeHtml(t.location)}</div>
        </div>
      </div>
      <div class="list-card-body">
        <div style="font-size:13px; font-weight:700;">
          <span style="background:#dcfce7; color:#166534; padding:3px 10px; border-radius:999px; font-size:11px;">Sponsor</span>
          &nbsp; ${escapeHtml(t.sponsor)}
        </div>
        <div class="card-btn-row">
          <button class="btn-outline-green" onclick="continueTournament('${t.id}')">Details</button>
          <button class="btn-solid-green" onclick="continueTournament('${t.id}')">Continue →</button>
        </div>
      </div>
    </div>
  `).join("");
}

function createMatch() {
  const group = (document.getElementById("inpMatchGroup")?.value || "Group A").trim();
  const t1 = (document.getElementById("inpTeam1")?.value || "TEAM A").trim().toUpperCase();
  const t2 = (document.getElementById("inpTeam2")?.value || "TEAM B").trim().toUpperCase();
  const overs = Math.max(1, parseInt(document.getElementById("inpMatchOvers")?.value || "12", 10));
  const tour = getActiveTournament();

  const newMatch = {
    id: "m_" + Date.now(),
    tournamentId: tour.id,
    matchNo: appState.matches.length + 1,
    group,
    team1: t1,
    team2: t2,
    battingTeam: t1,
    bowlingTeam: t2,
    totalOvers: overs,
    status: "LIVE",
    innings: 1,
    target: null,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    fours: 0,
    sixes: 0,
    extras: 0,
    thisOver: [],
    striker: { name: `${t1.slice(0, 3)} BAT 1`, runs: 0, balls: 0, fours: 0, sixes: 0, out: false },
    nonStriker: { name: `${t1.slice(0, 3)} BAT 2`, runs: 0, balls: 0, fours: 0, sixes: 0, out: false },
    bowler: { name: `${t2.slice(0, 3)} BOWL 1`, balls: 0, maidens: 0, runs: 0, wickets: 0 },
    batters: [
      { name: `${t1.slice(0, 3)} BAT 1`, runs: 0, balls: 0, fours: 0, sixes: 0, status: "batting" },
      { name: `${t1.slice(0, 3)} BAT 2`, runs: 0, balls: 0, fours: 0, sixes: 0, status: "batting" }
    ],
    bowlers: [
      { name: `${t2.slice(0, 3)} BOWL 1`, balls: 0, maidens: 0, runs: 0, wickets: 0 }
    ],
    history: []
  };

  appState.matches.unshift(newMatch);
  appState.activeMatchId = newMatch.id;
  saveState();
  closeModal("modal-create-match");
  renderMatches();
}

function openScoringPage(matchId) {
  appState.activeMatchId = matchId;
  saveState();
  showScreen("controller");
}

function renderMatches() {
  const tour = getActiveTournament();
  const list = appState.matches.filter((m) => m.tournamentId === tour.id);
  const heading = document.getElementById("activeTourHeading");
  const badge = document.getElementById("matchCountBadge");
  const container = document.getElementById("matchListContainer");

  if (heading) heading.textContent = `🏆 ${tour.name} · Matches`;
  if (badge) badge.textContent = `Total: ${list.length}`;
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<div class="list-card"><div class="list-card-body">No matches yet. Tap <b>+ Create Match</b> above.</div></div>`;
    return;
  }

  container.innerHTML = list.map((m) => `
    <div class="list-card">
      <div class="match-card-top">
        <span class="status-badge ${m.status === "LIVE" ? "live" : ""}">${escapeHtml(m.status)}</span>
        <span style="font-size:12px; font-weight:800;">🏆 ${escapeHtml(tour.name)} · MATCH #${m.matchNo}</span>
      </div>
      <div class="match-teams">
        <div style="font-size:12px; color:#64748b; font-weight:700;">${escapeHtml(m.group)} | ${m.totalOvers} Overs</div>
        <div class="team-score-line">
          <span>🏏 ${escapeHtml(m.team1)}</span>
          <span>${m.battingTeam === m.team1 ? `${m.runs}-${m.wickets} (${formatOvers(m.legalBalls)})` : "-"}</span>
        </div>
        <div class="team-score-line">
          <span>🏏 ${escapeHtml(m.team2)}</span>
          <span>${m.battingTeam === m.team2 ? `${m.runs}-${m.wickets} (${formatOvers(m.legalBalls)})` : "-"}</span>
        </div>
        <button class="btn-scoring-full" onclick="openScoringPage('${m.id}')">🏏 Scoring Page</button>
      </div>
    </div>
  `).join("");
}

/* ---------------- SCORING ENGINE ---------------- */
function pushUndoSnapshot(m) {
  const clone = JSON.parse(JSON.stringify(m));
  clone.history = [];
  m.history.push(clone);
  if (m.history.length > 30) m.history.shift();
}

function undoLastBall() {
  const m = getActiveMatch();
  if (!m.history || !m.history.length) {
    alert("Nothing to undo.");
    return;
  }
  const prevHistory = m.history.slice(0, -1);
  const restored = m.history[m.history.length - 1];
  restored.history = prevHistory;
  const idx = appState.matches.findIndex((item) => item.id === m.id);
  appState.matches[idx] = restored;
  saveState();
  renderController();
}

function recordBall(runsScored) {
  const m = getActiveMatch();
  pushUndoSnapshot(m);

  const isWide = !!document.getElementById("extWide")?.checked;
  const isNoBall = !!document.getElementById("extNoBall")?.checked;
  const isBye = !!document.getElementById("extBye")?.checked;
  const isLegBye = !!document.getElementById("extLegBye")?.checked;
  const isWicket = !!document.getElementById("extWicket")?.checked;

  const isLegalDelivery = !isWide && !isNoBall;
  const extraRuns = (isWide ? 1 + runsScored : 0) + (isNoBall ? 1 : 0) + ((isBye || isLegBye) ? runsScored : 0);
  const batRuns = (!isWide && !isBye && !isLegBye) ? runsScored : 0;
  const totalAdded = isWide ? (1 + runsScored) : (isNoBall ? (1 + batRuns) : (batRuns + ((isBye || isLegBye) ? runsScored : 0)));

  m.runs += totalAdded;
  m.extras += (isWide || isNoBall || isBye || isLegBye) ? (isWide || isNoBall ? 1 + (isNoBall ? 0 : 0) : runsScored) : 0;
  if (batRuns === 4) m.fours += 1;
  if (batRuns === 6) m.sixes += 1;

  // Striker stats
  if (!isWide) {
    m.striker.balls += 1;
  }
  m.striker.runs += batRuns;
  if (batRuns === 4) m.striker.fours += 1;
  if (batRuns === 6) m.striker.sixes += 1;

  // Bowler stats
  if (isLegalDelivery) {
    m.bowler.balls += 1;
    m.legalBalls += 1;
  }
  m.bowler.runs += (isBye || isLegBye) ? 0 : totalAdded;

  // Ball label for this over
  let label = `${runsScored}`;
  if (isWide) label = runsScored > 0 ? `${runsScored + 1}Wd` : "Wd";
  else if (isNoBall) label = runsScored > 0 ? `${runsScored + 1}Nb` : "Nb";
  else if (isBye) label = `${runsScored}B`;
  else if (isLegBye) label = `${runsScored}LB`;
  else if (runsScored === 0) label = "•";
  if (isWicket) label += "W";

  if (m.legalBalls > 0 && m.legalBalls % 6 === 1 && isLegalDelivery && m.thisOver.length >= 6) {
    m.thisOver = [];
  }
  m.thisOver.push(label);

  // Event & Pop-up Graphic Trigger
  if (isWicket) {
    m.wickets += 1;
    m.bowler.wickets += 1;
    const nextName = prompt("Wicket! Enter incoming batsman name:", `BATTER ${m.wickets + 2}`) || `BATTER ${m.wickets + 2}`;
    m.striker = { name: nextName.trim().toUpperCase(), runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
    syncBatterRecord(m.striker);
    appState.activeGraphicKey = "LAST WICKET";
    showTransientPopup("WICKET!", `${label} · ${m.battingTeam} ${m.runs}/${m.wickets} (${formatOvers(m.legalBalls)})`, "card-wicket");
  } else if (batRuns === 6) {
    appState.activeGraphicKey = "INNINGS SIX";
    showTransientPopup("MAXIMUM SIX! (6)", `${m.striker.name} launches it for 6! Score: ${m.runs}/${m.wickets}`, "card-six");
  } else if (batRuns === 4) {
    appState.activeGraphicKey = "INNINGS FOUR";
    showTransientPopup("BOUNDARY FOUR! (4)", `${m.striker.name} finds the boundary for 4! Score: ${m.runs}/${m.wickets}`, "card-four");
  }

  // Rotate strike on odd runs
  if (batRuns % 2 === 1 || ((isBye || isLegBye) && runsScored % 2 === 1)) {
    swapBatters(false);
  }

  // Over completion check
  if (isLegalDelivery && m.legalBalls % 6 === 0) {
    swapBatters(false);
    const nextBowler = prompt("Over complete! Enter next bowler name:", m.bowler.name);
    if (nextBowler && nextBowler.trim()) {
      syncBowlerRecord(m.bowler);
      m.bowler = { name: nextBowler.trim().toUpperCase(), balls: 0, maidens: 0, runs: 0, wickets: 0 };
    }
  }

  syncBatterRecord(m.striker);
  syncBatterRecord(m.nonStriker);
  syncBowlerRecord(m.bowler);
  resetExtrasCheckboxes();
  saveState();
  renderController();
}

function resetExtrasCheckboxes() {
  ["extWide", "extNoBall", "extBye", "extLegBye", "extWicket"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.checked = false;
  });
}

function swapBatters(persist = true) {
  const m = getActiveMatch();
  const temp = m.striker;
  m.striker = m.nonStriker;
  m.nonStriker = temp;
  if (persist) {
    saveState();
    renderController();
  }
}

function openOpeningModal() {
  const m = getActiveMatch();
  const s1 = prompt("Striker Name:", m.striker.name);
  const s2 = prompt("Non-Striker Name:", m.nonStriker.name);
  const bw = prompt("Opening Bowler Name:", m.bowler.name);
  if (s1) m.striker.name = s1.trim().toUpperCase();
  if (s2) m.nonStriker.name = s2.trim().toUpperCase();
  if (bw) m.bowler.name = bw.trim().toUpperCase();
  saveState();
  renderController();
}

function retireBatter() {
  const m = getActiveMatch();
  const newName = prompt("Retired! Enter replacement batter name:", "NEW BATTER");
  if (!newName) return;
  m.striker = { name: newName.trim().toUpperCase(), runs: 0, balls: 0, fours: 0, sixes: 0, out: false };
  syncBatterRecord(m.striker);
  saveState();
  renderController();
}

function changeBowlerPrompt() {
  const m = getActiveMatch();
  const bw = prompt("New Bowler Name:", m.bowler.name);
  if (!bw) return;
  syncBowlerRecord(m.bowler);
  m.bowler = { name: bw.trim().toUpperCase(), balls: 0, maidens: 0, runs: 0, wickets: 0 };
  saveState();
  renderController();
}

function editScorePrompt() {
  const m = getActiveMatch();
  pushUndoSnapshot(m);
  const r = parseInt(prompt("Edit Total Runs:", m.runs), 10);
  const w = parseInt(prompt("Edit Total Wickets:", m.wickets), 10);
  if (!Number.isNaN(r)) m.runs = Math.max(0, r);
  if (!Number.isNaN(w)) m.wickets = Math.max(0, w);
  saveState();
  renderController();
}

function endInnings() {
  const m = getActiveMatch();
  if (m.innings === 1) {
    m.target = m.runs + 1;
    m.innings = 2;
    m.status = "INNINGS BREAK";
    const nextBat = m.battingTeam === m.team1 ? m.team2 : m.team1;
    const nextBowl = m.battingTeam;
    m.battingTeam = nextBat;
    m.bowlingTeam = nextBowl;
    m.runs = 0;
    m.wickets = 0;
    m.legalBalls = 0;
    m.thisOver = [];
    alert(`First Innings Ended! Target: ${m.target} runs.`);
  } else {
    m.status = "COMPLETED";
    alert("Match Completed!");
  }
  saveState();
  renderController();
}

function syncBatterRecord(batter) {
  const m = getActiveMatch();
  const idx = m.batters.findIndex((b) => b.name === batter.name);
  const rec = { ...batter, status: "batting" };
  if (idx >= 0) m.batters[idx] = rec;
  else m.batters.push(rec);
}

function syncBowlerRecord(bowler) {
  const m = getActiveMatch();
  const idx = m.bowlers.findIndex((b) => b.name === bowler.name);
  const rec = { ...bowler };
  if (idx >= 0) m.bowlers[idx] = rec;
  else m.bowlers.push(rec);
}

/* ---------------- GRAPHICS & OVERLAY RENDERING ---------------- */
function initGraphicsDrawerButtons() {
  const container = document.getElementById("gfxButtonsContainer");
  if (!container) return;

  container.innerHTML = GRAPHICS_BUTTONS.map((label) => `
    <button class="gfx-btn ${appState.activeGraphicKey === label ? "active" : ""}" onclick="triggerBroadcastCard('${label}')">${label}</button>
  `).join("");
}

function triggerBroadcastCard(key) {
  appState.activeGraphicKey = key;
  saveState();
  initGraphicsDrawerButtons();
  renderBroadcastStage();
  const modal = document.getElementById("liveOverlayModal");
  if (modal && modal.classList.contains("hidden")) {
    modal.classList.remove("hidden");
  }
}

function triggerCustomText() {
  const txt = prompt("Enter Custom Broadcast Ticker Text:", appState.customBannerText);
  if (txt && txt.trim()) {
    appState.customBannerText = txt.trim();
    triggerBroadcastCard("CUSTOM TEXT");
  }
}

function triggerPlayerStat(statType) {
  const selected = document.getElementById("selectPlayerDropdown")?.value || getActiveMatch().striker.name;
  appState.activeGraphicKey = `${statType}: ${selected}`;
  saveState();
  renderBroadcastStage();
  document.getElementById("liveOverlayModal")?.classList.remove("hidden");
}

function sendCustomSpeedOrWagon() {
  const spd = document.getElementById("chkBallSpeed")?.checked;
  const wag = document.getElementById("chkWagon")?.checked;
  const msg = `${spd ? "BALL SPEED: 142 KPH " : ""}${wag ? "WAGON WHEEL ACTIVE" : ""}`.trim() || "DISPLAY UPDATED";
  showTransientPopup("BROADCAST FEED", msg, "card-four");
}

function hideOverlayCard() {
  const slot = document.getElementById("broadcastPopupSlot");
  if (slot) slot.innerHTML = "";
}

function showTransientPopup(title, subtitle, extraClass = "") {
  const slot = document.getElementById("broadcastPopupSlot");
  if (!slot) return;
  slot.innerHTML = `
    <div class="gfx-popup-card ${extraClass}">
      <div class="gfx-title">${escapeHtml(title)}</div>
      <div class="gfx-sub">${escapeHtml(subtitle)}</div>
    </div>
  `;
}

function renderBroadcastStage() {
  const stage = document.getElementById("broadcastStage");
  const scoreSlot = document.getElementById("broadcastScorebugSlot");
  const popupSlot = document.getElementById("broadcastPopupSlot");
  if (!stage || !scoreSlot || !popupSlot) return;

  const m = getActiveMatch();
  const tour = getActiveTournament();
  stage.className = `broadcast-stage theme-${appState.theme === "champions" ? "champions" : "psl2026"}`;

  const bugClass = appState.theme === "champions" ? "ct-scorebug" : "psl-scorebug";
  const themeLabel = appState.theme === "champions" ? "CHAMPIONS TROPHY EDITION" : "PSL 2026 BROADCAST";

  scoreSlot.innerHTML = `
    <div class="${bugClass}">
      <div class="sb-top">
        <span>${escapeHtml(m.team1)} vs ${escapeHtml(m.team2)}</span>
        <span class="sb-score">${m.battingTeam} ${m.runs}/${m.wickets}</span>
        <span>${formatOvers(m.legalBalls)} / ${m.totalOvers}</span>
      </div>
      <div class="sb-bottom">
        <span>★ ${escapeHtml(m.striker.name)} ${m.striker.runs}(${m.striker.balls})</span>
        <span>CRR: ${calcCRR(m.runs, m.legalBalls)}${m.target ? ` | TGT: ${m.target}` : ""}</span>
        <span>${themeLabel}</span>
      </div>
    </div>
  `;

  const key = appState.activeGraphicKey || "MATCH SUMMARY";
  if (key.includes("BATT SUMMARY")) {
    popupSlot.innerHTML = `
      <div class="gfx-popup-card">
        <div class="gfx-title">🏏 BATTING SUMMARY — ${escapeHtml(m.battingTeam)}</div>
        <table class="gfx-stats-table">
          <thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th></tr></thead>
          <tbody>
            ${m.batters.map((b) => `<tr><td>${escapeHtml(b.name)}</td><td>${b.runs}</td><td>${b.balls}</td><td>${b.fours}</td><td>${b.sixes}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else if (key.includes("BOWL SUMMARY")) {
    popupSlot.innerHTML = `
      <div class="gfx-popup-card">
        <div class="gfx-title">⚾ BOWLING SUMMARY — ${escapeHtml(m.bowlingTeam)}</div>
        <table class="gfx-stats-table">
          <thead><tr><th>Bowler</th><th>O</th><th>R</th><th>W</th><th>Econ</th></tr></thead>
          <tbody>
            ${m.bowlers.map((bw) => {
              const econ = bw.balls ? ((bw.runs / bw.balls) * 6).toFixed(1) : "0.0";
              return `<tr><td>${escapeHtml(bw.name)}</td><td>${formatOvers(bw.balls)}</td><td>${bw.runs}</td><td>${bw.wickets}</td><td>${econ}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  } else {
    popupSlot.innerHTML = `
      <div class="gfx-popup-card">
        <div class="gfx-title">${escapeHtml(key)}</div>
        <div class="gfx-sub">
          ${key === "CUSTOM TEXT" ? escapeHtml(appState.customBannerText) :
            `${escapeHtml(tour.name)} (${escapeHtml(tour.location)}) · ${escapeHtml(m.team1)} vs ${escapeHtml(m.team2)} · Score: ${m.runs}/${m.wickets} (${formatOvers(m.legalBalls)}/${m.totalOvers} Ov) · CRR: ${calcCRR(m.runs, m.legalBalls)}`}
        </div>
      </div>
    `;
  }
}

function renderController() {
  const m = getActiveMatch();
  const tour = getActiveTournament();

  document.getElementById("ctrlMatchHeader").textContent = `${m.team1} VS ${m.team2}`;
  document.getElementById("ctrlStrikerName").textContent = `➤ ${m.striker.name}`;
  document.getElementById("ctrlStrikerScore").textContent = `${m.striker.runs} (${m.striker.balls})`;
  document.getElementById("ctrlNonStrikerName").innerHTML = `&nbsp;&nbsp;&nbsp;${escapeHtml(m.nonStriker.name)}`;
  document.getElementById("ctrlNonStrikerScore").textContent = `${m.nonStriker.runs} (${m.nonStriker.balls})`;

  document.getElementById("ctrlBatTeamShort").textContent = m.battingTeam.slice(0, 4);
  document.getElementById("ctrlMainScore").textContent = `${m.runs}-${m.wickets}`;
  document.getElementById("ctrlOversText").textContent = `${formatOvers(m.legalBalls)} / ${m.totalOvers}`;
  document.getElementById("ctrlMatchSubInfo").textContent =
    `MATCH NO: ${m.matchNo} | ${tour.name.toUpperCase()} | CRR: ${calcCRR(m.runs, m.legalBalls)}${m.target ? ` | TARGET: ${m.target}` : ""}`;

  const bEcon = m.bowler.balls ? ((m.bowler.runs / m.bowler.balls) * 6).toFixed(1) : "0.0";
  document.getElementById("ctrlBowlerName").textContent = m.bowler.name;
  document.getElementById("ctrlBowlerFig").textContent = `${m.bowler.wickets}-${m.bowler.runs} (${formatOvers(m.bowler.balls)}) · ER ${bEcon}`;

  const ballsEl = document.getElementById("ctrlThisOverBalls");
  ballsEl.innerHTML = m.thisOver.map((b) => `<span class="ball-chip">${escapeHtml(b)}</span>`).join("");

  const dd = document.getElementById("selectPlayerDropdown");
  if (dd) {
    const names = Array.from(new Set([m.striker.name, m.nonStriker.name, m.bowler.name, ...m.batters.map((x) => x.name)]));
    dd.innerHTML = names.map((n) => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join("");
  }

  initGraphicsDrawerButtons();
  renderBroadcastStage();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ---------------- INIT ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  selectOverlayTheme(appState.theme || "psl2026");
  renderTournaments();
  renderMatches();
  renderController();
  saveState();
});
