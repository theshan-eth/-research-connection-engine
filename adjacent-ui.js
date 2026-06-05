/* ============================================================
   ADJACENT · UI layer
   DOM rendering + graph canvas + events. Depends on adjacent-core.js
   ============================================================ */

const els = {
  navLinks: [...document.querySelectorAll(".nav-link")],
  screens: [...document.querySelectorAll(".screen")],
  activeResearcher: document.querySelector("#activeResearcher"),
  datasetStatus: document.querySelector("#datasetStatus"),

  // matches screen
  matchWhoName: document.querySelector("#matchWhoName"),
  matchFingerprint: document.querySelector("#matchFingerprint"),
  matchCount: document.querySelector("#matchCount"),
  heroMatch: document.querySelector("#heroMatch"),
  collabSort: document.querySelector("#collabSort"),
  matchFeed: document.querySelector("#matchFeed"),

  // you screen
  profileFiles: document.querySelector("#profileFiles"),
  fileList: document.querySelector("#fileList"),
  profileName: document.querySelector("#profileName"),
  profileDiscipline: document.querySelector("#profileDiscipline"),
  profileText: document.querySelector("#profileText"),
  analyzeProfile: document.querySelector("#analyzeProfile"),
  loadDemo: document.querySelector("#loadDemo"),
  clearProfile: document.querySelector("#clearProfile"),
  exportBrief: document.querySelector("#exportBrief"),
  profileTitle: document.querySelector("#profileTitle"),
  profileDisc: document.querySelector("#profileDisc"),
  profileSummary: document.querySelector("#profileSummary"),
  profileConceptCount: document.querySelector("#profileConceptCount"),
  profileMethodCount: document.querySelector("#profileMethodCount"),
  profileMatchCount: document.querySelector("#profileMatchCount"),
  conceptTags: document.querySelector("#conceptTags"),
  methodTags: document.querySelector("#methodTags"),

  // map
  graphFocus: document.querySelector("#graphFocus"),
  conceptCanvas: document.querySelector("#conceptCanvas"),
  selectedConcept: document.querySelector("#selectedConcept"),
  conceptDetail: document.querySelector("#conceptDetail"),
  conceptResearchers: document.querySelector("#conceptResearchers"),

  // search
  conceptQuery: document.querySelector("#conceptQuery"),
  runSearch: document.querySelector("#runSearch"),
  searchResults: document.querySelector("#searchResults"),

  // meeting
  meetingTranscript: document.querySelector("#meetingTranscript"),
  analyzeMeeting: document.querySelector("#analyzeMeeting"),
  loadMeetingDemo: document.querySelector("#loadMeetingDemo"),
  barrierReport: document.querySelector("#barrierReport"),
  meetingOutput: document.querySelector("#meetingOutput"),

  // teams
  teamSelector: document.querySelector("#teamSelector"),
  teamSelectedCount: document.querySelector("#teamSelectedCount"),
  generateTeamIdeas: document.querySelector("#generateTeamIdeas"),
  selectVisibleTeam: document.querySelector("#selectVisibleTeam"),
  clearTeam: document.querySelector("#clearTeam"),
  copyTeamBrief: document.querySelector("#copyTeamBrief"),
  teamIdeas: document.querySelector("#teamIdeas"),

  // validation
  buildValidationQueue: document.querySelector("#buildValidationQueue"),
  exportFeedback: document.querySelector("#exportFeedback"),
  importFeedbackFile: document.querySelector("#importFeedbackFile"),
  feedbackTotal: document.querySelector("#feedbackTotal"),
  feedbackYes: document.querySelector("#feedbackYes"),
  feedbackMaybe: document.querySelector("#feedbackMaybe"),
  feedbackNo: document.querySelector("#feedbackNo"),
  feedbackSummary: document.querySelector("#feedbackSummary"),
  validationQueueStatus: document.querySelector("#validationQueueStatus"),
  validationQueue: document.querySelector("#validationQueue"),
};

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ============================================================
   TAGS
   ============================================================ */
function tagHTML(items, cls = "") {
  return items.map((i) => `<span class="tag ${cls}">${esc(titleCase(i))}</span>`).join("");
}
function renderTagCloud(node, items, cls = "") {
  node.innerHTML = items.slice(0, 14).map((i) => `<span class="tag ${cls}">${esc(titleCase(i))}</span>`).join("");
}

function selectedTeam() {
  return selectedTeamProfiles();
}

function feedbackFieldSelected(record, field, value) {
  return String(record[field] || "") === value ? "selected" : "";
}

function feedbackControls(active, match, mode = "match") {
  const record = feedbackFor(active, match.profile, match);
  const context = {
    pair_id: record.pair_id,
    researchers: record.researchers,
    score: record.score,
    score_label: record.score_label,
    confidence_band: record.confidence_band,
    collaboration_type: record.collaboration_type,
    shared_ground: record.shared_ground,
    productive_asymmetry: record.productive_asymmetry,
    validation_flags: record.validation_flags,
  };
  return `
    <div class="feedback-panel" data-feedback-key="${esc(record.pair_id)}" data-feedback-context="${encodeURIComponent(JSON.stringify(context))}">
      <label>
        <span>Intro?</span>
        <select class="feedback-input" data-feedback-field="useful_intro">
          <option value="">Unreviewed</option>
          <option value="yes" ${feedbackFieldSelected(record, "useful_intro", "yes")}>Yes</option>
          <option value="maybe" ${feedbackFieldSelected(record, "useful_intro", "maybe")}>Maybe</option>
          <option value="no" ${feedbackFieldSelected(record, "useful_intro", "no")}>No</option>
        </select>
      </label>
      <label>
        <span>Reason</span>
        <select class="feedback-input" data-feedback-field="reason">
          <option value="">Select reason</option>
          ${FEEDBACK_REASONS.map(([value, label]) => `<option value="${value}" ${feedbackFieldSelected(record, "reason", value)}>${label}</option>`).join("")}
        </select>
      </label>
      <label>
        <span>Confidence</span>
        <select class="feedback-input" data-feedback-field="confidence">
          <option value="">Unset</option>
          <option value="low" ${feedbackFieldSelected(record, "confidence", "low")}>Low</option>
          <option value="medium" ${feedbackFieldSelected(record, "confidence", "medium")}>Medium</option>
          <option value="high" ${feedbackFieldSelected(record, "confidence", "high")}>High</option>
        </select>
      </label>
      <label class="feedback-note">
        <span>Reviewer note</span>
        <input class="feedback-input" data-feedback-field="note" type="text" value="${esc(record.note)}" placeholder="${mode === "validation" ? "What makes this worth or not worth an intro?" : "Challenge or clarify this match"}" />
      </label>
    </div>`;
}

function renderSignalPills(match) {
  const band = match.confidenceBand || "promising signal";
  const flags = match.validationFlags || [];
  return `
    <div class="signal-pills">
      <span>${esc(titleCase(band))}</span>
      ${flags.slice(0, 2).map((flag) => `<span>${esc(titleCase(String(flag).replace(/_/g, " ")))}</span>`).join("")}
    </div>`;
}

/* ============================================================
   HERO MATCH (orb bridge)
   ============================================================ */
function heroSVG() {
  return `
    <svg viewBox="0 0 1100 250" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <radialGradient id="gYou" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#8aa0ff" stop-opacity="0.95"/>
          <stop offset="52%" stop-color="#5a6fd6" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#5a6fd6" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="gThem" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#6fe6c1" stop-opacity="0.95"/>
          <stop offset="52%" stop-color="#2fae8c" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#2fae8c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="gArc" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#8aa0ff"/>
          <stop offset="100%" stop-color="#6fe6c1"/>
        </linearGradient>
      </defs>
      <path d="M 250 128 C 440 44, 660 44, 850 128" fill="none" stroke="url(#gArc)" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round" opacity="0.85"/>
      <circle cx="215" cy="128" r="104" fill="url(#gYou)"/>
      <circle cx="215" cy="128" r="50" fill="#0e1016" stroke="#8aa0ff" stroke-width="1.5"/>
      <circle cx="885" cy="128" r="104" fill="url(#gThem)"/>
      <circle cx="885" cy="128" r="50" fill="#0e1016" stroke="#6fe6c1" stroke-width="1.5"/>
    </svg>`;
}

function renderHero(active, match, rankLabel) {
  if (!active || !match) {
    els.heroMatch.innerHTML = `<div class="summary-text muted" style="padding:30px 6px">No matches yet. Add more profile text on the <b>You</b> screen, or pick a researcher to view as.</div>`;
    return;
  }
  const x = match.explanation;
  const dist = fieldsApart(active, match.profile);
  const evA = typeof x.evidenceA === "string" ? { title: x.evidenceA, detail: "" } : x.evidenceA;
  const evB = typeof x.evidenceB === "string" ? { title: x.evidenceB, detail: "" } : x.evidenceB;
  const band = match.confidenceBand || "promising signal";
  els.heroMatch.innerHTML = `
    <div class="hero-eyebrow"><span class="ln"></span><span>The Match · ${esc(rankLabel)} · ${esc(titleCase(band))}</span></div>
    <h2 class="hero-headline">You should meet <em>${esc(match.profile.name)}.</em></h2>

    <div class="bridge-stage">
      ${heroSVG()}
      <div class="bridge-chip">
        <span class="cap">bridged by</span>
        <span class="word">${esc(titleCase(x.sharedConcept))}</span>
      </div>
      <div class="bridge-mid">
        <div class="num">${dist} field${dist === 1 ? "" : "s"}</div>
        <div class="lbl">apart</div>
      </div>
      <div class="orb-card you">
        <div class="orb-role">You</div>
        <div class="orb-name">${esc(active.name)}</div>
        <div class="orb-field">${esc(titleCase(active.discipline))}</div>
      </div>
      <div class="orb-card them">
        <div class="orb-role">Suggested · ${x.scoreLabel}</div>
        <div class="orb-name">${esc(match.profile.name)}</div>
        <div class="orb-field">${esc(titleCase(match.profile.discipline))}</div>
      </div>
    </div>

    <div class="ev-row">
      <div class="ev-card">
        <div class="ev-label"><span class="pip" style="background:#8aa0ff;box-shadow:0 0 10px #8aa0ff"></span>Evidence · you</div>
        <div class="ev-who">${esc(evA.title)}</div>
        <div class="ev-body">${esc(evA.detail)}</div>
      </div>
      <div class="ev-card">
        <div class="ev-label"><span class="pip" style="background:#6fe6c1;box-shadow:0 0 10px #6fe6c1"></span>Evidence · them</div>
        <div class="ev-who">${esc(evB.title)}</div>
        <div class="ev-body">${esc(evB.detail)}</div>
      </div>
      <div class="ev-card prompt-card">
        <div class="ev-label">First conversation</div>
        <div class="prompt-text">${esc(x.prompt)}</div>
      </div>
    </div>

    <div class="hero-foot">
      <div class="tags">
        <span class="tagcap">Shared</span>
        ${tagHTML(x.shared.slice(0, 3), "shared")}
        ${x.stretch.length ? `<span class="tagcap" style="margin-left:8px">They add</span>${tagHTML(x.stretch.slice(0, 2), "add")}` : ""}
      </div>
      <div class="tags">
        <button class="btn sm inspect-match" data-id="${esc(match.profile.id)}" type="button">Inspect profile</button>
        <button class="btn solid sm" id="nextMatchBtn" type="button">Next match →</button>
      </div>
    </div>
    ${feedbackControls(active, match)}`;
}

/* ============================================================
   MATCH FEED
   ============================================================ */
function renderFeed(matches) {
  if (!matches.length) {
    els.matchFeed.innerHTML = `<p class="muted" style="padding:8px 2px">No further matches.</p>`;
    return;
  }
  els.matchFeed.innerHTML = matches.map((match, idx) => {
    const x = match.explanation;
    const dist = fieldsApart(state.activeProfile, match.profile);
    const scorePct = x.scorePct == null ? Math.round(match.score * 100) : x.scorePct;
    return `
      <article class="feed-card">
        <div class="feed-rank"><b>${String(idx + 2).padStart(2, "0")}</b></div>
        <div class="feed-main">
          <div class="feed-topline">
            <span class="feed-name">${esc(match.profile.name)}</span>
            <span class="feed-field">${esc(titleCase(match.profile.discipline))}</span>
          </div>
          <div class="feed-bridge">
            <span class="dist">bridged by</span>
            <span class="chip">${esc(titleCase(x.sharedConcept))}</span>
            <span class="arrow">·</span>
            <span class="dist">${dist} field${dist === 1 ? "" : "s"} apart</span>
          </div>
          ${renderSignalPills(match)}
          <div class="feed-why">${esc(x.text)}</div>
          <div class="feed-tags">
            ${tagHTML(x.shared.slice(0, 3), "shared sm")}
            ${tagHTML(x.stretch.slice(0, 2), "add sm")}
          </div>
        </div>
        <div class="feed-side">
          <div class="feed-pct"><span class="n">${scorePct}</span><span class="c">signal</span></div>
          <div class="feed-actions">
            <button class="btn ghost sm inspect-match" data-id="${esc(match.profile.id)}" type="button">Inspect</button>
          </div>
        </div>
        ${feedbackControls(state.activeProfile, match)}
      </article>`;
  }).join("");
}

/* ============================================================
   RENDER: matches screen + profile fingerprint
   ============================================================ */
function renderProfile() {
  const profile = state.activeProfile;
  if (!profile) return;
  const matches = rankMatches(profile);
  state.heroIndex = Math.min(state.heroIndex, Math.max(matches.length - 1, 0));

  // Matches header
  els.matchWhoName.textContent = profile.name;
  els.matchCount.textContent = String(matches.length);
  renderTagCloud(els.matchFingerprint, profile.concepts.slice(0, 7), "shared sm");

  // Hero + feed
  renderMatchesView(matches);

  // You screen fingerprint
  els.profileTitle.textContent = profile.name;
  els.profileDisc.textContent = titleCase(profile.discipline);
  els.profileSummary.textContent = `Extracted ${profile.concepts.length} concepts, ${profile.methods.length} methods, and ${profile.dataAssets.length} data signals from the profile material.`;
  els.profileConceptCount.textContent = String(profile.concepts.length);
  els.profileMethodCount.textContent = String(profile.methods.length);
  els.profileMatchCount.textContent = String(matches.length);
  renderTagCloud(els.conceptTags, profile.concepts, "shared");
  renderTagCloud(els.methodTags, profile.methods.length ? profile.methods : ["No explicit methods detected"], "add");
  renderFeedbackSummary();

  // graph + search refresh
  state.graph = computeConceptGraph();
  populateGraphFocus(state.graph.nodes);
  renderGraph();
}

function renderMatchesView(matches) {
  const ranked = sortedMatches(matches);
  const heroMatch = ranked[state.heroIndex] || ranked[0];
  const rankLabel = ranked.length ? `No. ${String((state.heroIndex % ranked.length) + 1).padStart(2, "0")}` : "No. 01";
  renderHero(state.activeProfile, heroMatch, rankLabel);
  const rest = ranked.filter((_, i) => i !== state.heroIndex).slice(0, 11);
  renderFeed(rest);
}

function sortedMatches(matches) {
  const sort = els.collabSort.value;
  return [...matches].sort((a, b) => {
    if (sort === "distance") return b.distance - a.distance;
    if (sort === "similarity") return b.similarity - a.similarity;
    return b.score - a.score;
  });
}

/* ============================================================
   GRAPH (dark luminous canvas)
   ============================================================ */
function populateGraphFocus(concepts) {
  const current = els.graphFocus.value;
  els.graphFocus.innerHTML = concepts.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join("");
  if (current && concepts.some((c) => c.id === current)) els.graphFocus.value = current;
}

function graphLayout() {
  const canvas = els.conceptCanvas;
  const rect = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.max(640, Math.floor((rect.width || 880) * scale));
  canvas.height = Math.max(420, Math.floor((rect.height || 600) * scale));
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.38;
  return state.graph.nodes.map((node, index) => {
    const angle = (index / Math.max(state.graph.nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const ring = radius * (0.72 + (index % 3) * 0.13);
    return {
      ...node,
      x: centerX + Math.cos(angle) * ring,
      y: centerY + Math.sin(angle) * ring,
      r: 17 + Math.min(node.count, 5) * 4,
    };
  });
}

function renderGraph() {
  const canvas = els.conceptCanvas;
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const scale = window.devicePixelRatio || 1;
  const nodes = graphLayout();
  const width = canvas.width / scale;
  const height = canvas.height / scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#0b0d12";
  ctx.fillRect(0, 0, width, height);

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  ctx.lineCap = "round";
  for (const edge of state.graph.edges) {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;
    const grad = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
    grad.addColorStop(0, `rgba(138,160,255,${0.1 + edge.weight * 0.07})`);
    grad.addColorStop(1, `rgba(111,230,193,${0.1 + edge.weight * 0.07})`);
    ctx.strokeStyle = grad;
    ctx.lineWidth = 0.8 + edge.weight * 0.8;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  for (const node of nodes) {
    const selected = state.selectedConcept === node.id || els.graphFocus.value === node.id;
    const shared = node.count > 1;
    // glow
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
    if (selected) {
      ctx.shadowColor = "rgba(111,230,193,0.9)";
      ctx.shadowBlur = 26;
      ctx.fillStyle = "#6fe6c1";
    } else if (shared) {
      ctx.shadowColor = "rgba(138,160,255,0.55)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(138,160,255,0.85)";
    } else {
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(30,34,46,0.95)";
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = selected ? 2.5 : 1.2;
    ctx.strokeStyle = selected ? "#dffff4" : shared ? "rgba(138,160,255,0.7)" : "rgba(255,255,255,0.22)";
    ctx.stroke();

    ctx.fillStyle = selected ? "#06231c" : shared ? "#0e1016" : "#cdd4e8";
    ctx.font = "600 11px 'Space Grotesk', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const words = node.label.split(" ");
    const lines = words.length > 2 ? [words.slice(0, 2).join(" "), words.slice(2).join(" ")] : [node.label];
    lines.forEach((line, i) => ctx.fillText(line.slice(0, 16), node.x, node.y + (i - (lines.length - 1) / 2) * 13));
  }
  state.graph.nodes = nodes;
}

function selectConcept(conceptId) {
  const node = state.graph.nodes.find((n) => n.id === conceptId);
  if (!node) return;
  state.selectedConcept = conceptId;
  els.selectedConcept.textContent = node.label;
  const related = state.graph.edges
    .filter((e) => e.from === conceptId || e.to === conceptId)
    .map((e) => (e.from === conceptId ? e.to : e.from)).slice(0, 6).map(titleCase);
  els.conceptDetail.textContent = `${node.label} appears in ${node.profiles.length} researcher profile${node.profiles.length === 1 ? "" : "s"}. Related neighbors: ${related.join(", ") || "none yet"}.`;
  els.conceptResearchers.innerHTML = node.profiles
    .map((p) => `<article><strong>${esc(p.name)}</strong><span>${esc(titleCase(p.discipline))}</span></article>`).join("");
  els.graphFocus.value = conceptId;
  renderGraph();
}

/* ============================================================
   SEARCH
   ============================================================ */
function runConceptSearch() {
  const query = els.conceptQuery.value.trim();
  const queryProfile = extractProfile({ name: "Search Query", discipline: "", text: query, source: "query" });
  const qVector = termVector(queryProfile);
  const results = state.profiles.map((profile) => {
    const similarity = cosine(qVector, termVector(profile));
    const shared = intersection(queryProfile.concepts.concat(queryProfile.keywords), profile.concepts.concat(profile.keywords)).slice(0, 7);
    const expanded = SYNONYM_GROUPS.filter((g) => g.some((t) => normalize(query).includes(t))).flat().slice(0, 7);
    const domainFallback = intersection(profile.concepts.concat(profile.keywords), CONCEPT_LIBRARY).length * 0.01;
    const score = similarity + shared.length * 0.04 + intersection(expanded, profile.concepts.concat(profile.keywords)).length * 0.05 + domainFallback;
    return { profile, score, shared: uniq([...shared, ...intersection(expanded, profile.concepts.concat(profile.keywords))]) };
  }).sort((a, b) => b.score - a.score).slice(0, 9);

  els.searchResults.innerHTML = results.length
    ? results.map((r) => `
      <article class="result-card">
        <div class="topline">
          <div><h3>${esc(r.profile.name)}</h3><p class="field">${esc(titleCase(r.profile.discipline))}</p></div>
          <span class="result-pct">${Math.round(Math.min(r.score, 1) * 100)}%</span>
        </div>
        <p class="rel">${r.shared.length ? esc(r.shared.map(titleCase).join(", ")) : "Similar language and neighboring research structure."}</p>
        <div class="feed-tags">${tagHTML(r.profile.concepts.slice(0, 5), "shared sm")}</div>
      </article>`).join("")
    : `<article class="result-card"><h3>No profiles indexed</h3><p class="rel muted">Load the seed dataset or add a researcher profile before searching.</p></article>`;
}

/* ============================================================
   TEAM COLLABORATION GENERATOR
   ============================================================ */
function renderTeamSelector() {
  if (!els.teamSelector) return;
  const selected = new Set(state.selectedTeamIds);
  els.teamSelector.innerHTML = state.profiles.map((profile) => {
    const checked = selected.has(profile.id) ? "checked" : "";
    const concepts = profile.concepts.slice(0, 3).map(titleCase).join(", ") || "No concepts yet";
    return `
      <label class="team-option">
        <input type="checkbox" value="${esc(profile.id)}" ${checked} />
        <span class="team-check" aria-hidden="true"></span>
        <span class="team-option-main">
          <span class="team-name">${esc(profile.name)}</span>
          <span class="team-field">${esc(titleCase(profile.discipline))}</span>
          <span class="team-concepts">${esc(concepts)}</span>
        </span>
      </label>`;
  }).join("");
  updateTeamCount();
}

function updateTeamCount() {
  if (!els.teamSelectedCount) return;
  els.teamSelectedCount.textContent = String(state.selectedTeamIds.length);
}

function renderTeamIdeas() {
  if (!els.teamIdeas) return;
  const profiles = selectedTeam();
  updateTeamCount();
  if (profiles.length < 2) {
    els.teamIdeas.innerHTML = `
      <article class="result-card">
        <h3>Select 2+ researchers</h3>
        <p class="rel muted">Choose a pair or a small group to generate interdisciplinary collaboration concepts.</p>
      </article>`;
    return;
  }
  const ideas = generateInterdisciplinaryCollaborations(profiles);
  els.teamIdeas.innerHTML = ideas.map((idea, index) => `
    <article class="team-idea ${idea.type === "team" ? "team-idea-primary" : ""}">
      <div class="team-idea-top">
        <div>
          <div class="panel-eyebrow">${idea.type === "team" ? "Working group" : `Collaboration ${String(index + 1).padStart(2, "0")}`}</div>
          <h3>${esc(idea.title)}</h3>
        </div>
        <span class="result-pct">${Math.round(Math.min(idea.score, 1) * 100)}%</span>
      </div>
      <p class="rel">${esc(idea.rationale)}</p>
      <div class="team-roster">
        ${idea.researchers.map((profile) => `<span>${esc(profile.name)}</span>`).join("")}
      </div>
      <div class="team-signal-grid">
        <div>
          <span class="signal-label">Bridge signals</span>
          <div class="tags">${tagHTML((idea.shared.length ? idea.shared : ["adjacent research problem"]).slice(0, 5), "shared sm")}</div>
        </div>
        <div>
          <span class="signal-label">Complementary assets</span>
          <div class="tags">${tagHTML((idea.additions.length ? idea.additions : ["complementary evidence base"]).slice(0, 5), "add sm")}</div>
        </div>
      </div>
      <div class="team-prompt">
        <span>First conversation</span>
        <strong>${esc(idea.prompt)}</strong>
      </div>
    </article>`).join("");
}

function selectTopTeamMatches() {
  const active = state.activeProfile || state.profiles[0];
  if (!active) return;
  const matches = rankMatches(active).slice(0, 4).map((match) => match.profile.id);
  state.selectedTeamIds = uniq([active.id, ...matches]).slice(0, 5);
  renderTeamSelector();
  renderTeamIdeas();
}

function copyTeamBrief() {
  const profiles = selectedTeam();
  if (profiles.length < 2 || !els.copyTeamBrief) return;
  const ideas = generateInterdisciplinaryCollaborations(profiles).slice(0, 5);
  const text = [
    "Adjacent · Interdisciplinary Collaboration Brief",
    "",
    `Selected researchers: ${profiles.map((profile) => profile.name).join(", ")}`,
    "",
    "Generated collaboration concepts:",
    ...ideas.map((idea, index) => [
      `${index + 1}. ${idea.title}`,
      `Researchers: ${idea.researchers.map((profile) => profile.name).join(", ")}`,
      `Bridge signals: ${idea.shared.slice(0, 5).join(", ") || "adjacent research problem"}`,
      `Complementary assets: ${idea.additions.slice(0, 5).join(", ") || "complementary evidence base"}`,
      `Prompt: ${idea.prompt}`,
    ].join("\n")),
  ].join("\n");
  navigator.clipboard?.writeText(text);
  els.copyTeamBrief.textContent = "Copied ✓";
  setTimeout(() => { els.copyTeamBrief.textContent = "Copy brief"; }, 1300);
}

/* ============================================================
   VALIDATION LOOP
   ============================================================ */
function renderFeedbackSummary() {
  if (!els.feedbackTotal) return;
  const entries = feedbackEntries();
  const counts = entries.reduce((memo, entry) => {
    if (entry.useful_intro) memo[entry.useful_intro] = (memo[entry.useful_intro] || 0) + 1;
    return memo;
  }, {});
  els.feedbackTotal.textContent = String(entries.length);
  els.feedbackYes.textContent = String(counts.yes || 0);
  els.feedbackMaybe.textContent = String(counts.maybe || 0);
  els.feedbackNo.textContent = String(counts.no || 0);
  if (!entries.length) {
    els.feedbackSummary.textContent = "No structured match feedback has been captured yet.";
    return;
  }
  const reasons = entries.reduce((memo, entry) => {
    if (entry.reason) memo[entry.reason] = (memo[entry.reason] || 0) + 1;
    return memo;
  }, {});
  const summary = Object.entries(reasons)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([reason, count]) => `${titleCase(reason.replace(/_/g, " "))}: ${count}`)
    .join(", ");
  els.feedbackSummary.textContent = summary ? `Most common review reasons: ${summary}.` : "Labels captured; add reason codes to make the feedback useful for scorer evaluation.";
}

function buildValidationQueue() {
  if (!state.activeProfile) return;
  const top = rankMatches(state.activeProfile);
  const topIds = new Set(top.slice(0, 8).map((match) => match.profile.id));
  const contrastProfiles = state.profiles
    .filter((profile) => profile.id !== state.activeProfile.id && !topIds.has(profile.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((_, index) => index % 7 === 0)
    .slice(0, 6);
  const contrasts = contrastProfiles.map((profile) => {
    const match = rankMatches(state.activeProfile, [state.activeProfile, profile])[0];
    return match || {
      profile,
      score: 0,
      similarity: 0,
      distance: 0,
      confidenceBand: "weak signal",
      validationFlags: ["baseline_contrast"],
      collaborationType: "contrast candidate",
      explanation: {
        scoreLabel: "0%",
        scorePct: 0,
        text: `${profile.name} is included as a contrast candidate for calibration.`,
        evidenceA: `${state.activeProfile.name}'s profile evidence should be compared against this candidate.`,
        evidenceB: `${profile.name}'s profile evidence should be inspected for a real collaboration basis.`,
        prompt: "Would a facilitator still introduce these researchers after reading the evidence?",
        shared: [],
        stretch: [],
        sharedConcept: "contrast candidate",
      },
    };
  });
  state.validationQueue = [...top.slice(0, 8), ...top.slice(8, 14), ...contrasts].slice(0, 20);
  renderValidationQueue();
}

function renderValidationQueue() {
  if (!els.validationQueue) return;
  renderFeedbackSummary();
  if (!state.validationQueue?.length) {
    els.validationQueueStatus.textContent = "Not built";
    els.validationQueue.innerHTML = `<article class="result-card"><h3>Build a queue</h3><p class="rel muted">Review top-ranked, mid-ranked, and contrast candidates for the active researcher.</p></article>`;
    return;
  }
  els.validationQueueStatus.textContent = `${state.validationQueue.length} candidates`;
  els.validationQueue.innerHTML = state.validationQueue.map((match, index) => {
    const x = match.explanation;
    const evA = typeof x.evidenceA === "string" ? { title: x.evidenceA, detail: "" } : x.evidenceA;
    const evB = typeof x.evidenceB === "string" ? { title: x.evidenceB, detail: "" } : x.evidenceB;
    return `
      <article class="validation-card">
        <div class="validation-card-top">
          <div>
            <div class="panel-eyebrow">Candidate ${String(index + 1).padStart(2, "0")}</div>
            <h3>${esc(state.activeProfile.name)} × ${esc(match.profile.name)}</h3>
          </div>
          <span class="validation-hidden-score">Score hidden</span>
        </div>
        ${renderSignalPills(match)}
        <p class="rel">${esc(x.text)}</p>
        <div class="ev-row compact">
          <div class="ev-card">
            <div class="ev-label">Evidence · active</div>
            <div class="ev-who">${esc(evA.title)}</div>
            <div class="ev-body">${esc(evA.detail)}</div>
          </div>
          <div class="ev-card">
            <div class="ev-label">Evidence · candidate</div>
            <div class="ev-who">${esc(evB.title)}</div>
            <div class="ev-body">${esc(evB.detail)}</div>
          </div>
        </div>
        <div class="team-prompt"><span>Review prompt</span><strong>${esc(x.prompt)}</strong></div>
        ${feedbackControls(state.activeProfile, match, "validation")}
      </article>`;
  }).join("");
}

function exportFeedbackLabels() {
  const payload = {
    schema: "research-synergy-feedback.v1",
    exported_at: new Date().toISOString(),
    dataset_profile_count: state.profiles.length,
    labels: feedbackEntries(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `synergy-feedback-labels-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function importFeedbackLabels(file) {
  if (!file) return;
  const text = await file.text();
  let records = [];
  try {
    const parsed = JSON.parse(text);
    records = Array.isArray(parsed) ? parsed : parsed.labels || [];
  } catch {
    records = text.split(/\n+/).map((line) => line.trim()).filter(Boolean).map((line) => JSON.parse(line));
  }
  for (const record of records) {
    if (record?.pair_id) state.feedback.set(record.pair_id, { ...(state.feedback.get(record.pair_id) || {}), ...record });
  }
  saveFeedback();
  renderFeedbackSummary();
  renderMatchesView(rankMatches(state.activeProfile));
  renderValidationQueue();
}

/* ============================================================
   MEETING
   ============================================================ */
function loadMeetingDemo() {
  els.meetingTranscript.value =
    "Researcher A: We model infrastructure constraints and cascading failure risk in urban water systems. Researcher B: In distributed systems we call that fault tolerance under noisy communication. A: Our cost functions include maintenance tradeoffs and equity requirements. B: We optimize routing under uncertainty and use feedback from failed nodes to adapt schedules. Both: We need a shared definition of uncertainty and a pilot dataset.";
  analyzeMeeting();
}
function analyzeMeeting() {
  const text = els.meetingTranscript.value.trim();
  if (!text) {
    els.barrierReport.innerHTML = `<p class="muted">Paste a transcript or load the example.</p>`;
    els.meetingOutput.innerHTML = "";
    return;
  }
  const terms = uniq([...findTerms(text, CONCEPT_LIBRARY), ...findTerms(text, METHOD_TERMS), ...keywordCandidates(text, 12)]);
  const barriers = SYNONYM_GROUPS.map((g) => {
    const found = g.filter((t) => normalize(text).includes(t));
    return found.length > 1 ? found : null;
  }).filter(Boolean);
  els.barrierReport.innerHTML = barriers.length
    ? barriers.map((g) => `<article class="barrier-item flag"><strong>${esc(g.map(titleCase).join("  /  "))}</strong><span>These related terms appeared together — they may signal the same idea in different words. Worth checking with participants.</span></article>`).join("")
    : `<article class="barrier-item"><strong>No strong mismatch detected</strong><span>Ask participants to define uncertainty, evidence, and success criteria.</span></article>`;
  const prompts = [
    `Compare definitions of ${terms.find((t) => t.includes("uncertainty")) || "uncertainty"} before choosing methods.`,
    `Name the shared system unit: person, node, neighborhood, institution, or network.`,
    `Choose one 6–8 week pilot with one dataset, one method, and one falsifiable outcome.`,
    `Log terms each field uses differently and assign a shared glossary owner.`,
  ];
  els.meetingOutput.innerHTML = prompts.map((p) => `<article class="prompt-item"><strong>Prompt</strong><span>${esc(p)}</span></article>`).join("");
}

/* ============================================================
   PROFILE ACTIONS
   ============================================================ */
function loadActiveRecord() {
  const profile = state.profiles.find((p) => p.id === els.activeResearcher.value);
  if (!profile) return;
  state.files = [];
  els.fileList.innerHTML = "";
  state.heroIndex = 0;
  loadProfileIntoForm(profile);
}
function analyzeProfile(record = null) {
  const profile = extractProfile({
    name: els.profileName.value, discipline: els.profileDiscipline.value,
    text: els.profileText.value, source: record ? "dataset" : "user", record,
  });
  if (!profile.text.trim()) {
    els.profileSummary.textContent = "Add profile text before analysis.";
    return;
  }
  state.activeProfile = profile;
  state.heroIndex = 0;
  if (!state.profiles.some((p) => p.id === profile.id || p.name === profile.name)) state.profiles.unshift(profile);
  populateResearcherSelect();
  renderProfile();
}
async function handleFiles() {
  const files = [...els.profileFiles.files];
  const parsed = [];
  for (const file of files) {
    const readable = /\.(txt|md|csv)$/i.test(file.name);
    parsed.push({
      name: file.name, readable,
      text: readable ? await file.text() : `[Attached file: ${file.name}. Text extraction requires the backend ingestion pipeline.]`,
    });
  }
  state.files = parsed;
  els.fileList.innerHTML = parsed.map((f) => `<span class="file-pill">${esc(f.readable ? f.name : `${f.name} · needs server extraction`)}</span>`).join("");
}
function clearProfile() {
  state.files = [];
  els.profileName.value = "";
  els.profileDiscipline.value = "";
  els.profileText.value = "";
  els.fileList.innerHTML = "";
}
function exportBrief() {
  if (!state.activeProfile) return;
  const matches = rankMatches(state.activeProfile).slice(0, 5);
  const text = [
    `Adjacent · Research Connection Brief`, ``,
    `Researcher: ${state.activeProfile.name}`,
    `Discipline: ${state.activeProfile.discipline}`, ``,
    `Core concepts: ${state.activeProfile.concepts.slice(0, 10).join(", ")}`,
    `Methods: ${state.activeProfile.methods.slice(0, 8).join(", ") || "Not explicit"}`, ``,
    `Recommended collaborators:`,
    ...matches.map((m, i) => `${i + 1}. ${m.profile.name} (${m.explanation.scoreLabel}) — bridged by ${titleCase(m.explanation.sharedConcept)}. ${m.explanation.text}`),
  ].join("\n");
  navigator.clipboard?.writeText(text);
  els.exportBrief.textContent = "Copied ✓";
  setTimeout(() => { els.exportBrief.textContent = "Copy brief"; }, 1300);
}

/* ============================================================
   NAV + DATA
   ============================================================ */
function activateScreen(id) {
  els.navLinks.forEach((t) => t.classList.toggle("active", t.dataset.screen === id));
  els.screens.forEach((s) => s.classList.toggle("active", s.id === `screen-${id}`));
  if (id === "map") setTimeout(renderGraph, 30);
  if (id === "validation") renderValidationQueue();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function populateResearcherSelect() {
  els.activeResearcher.innerHTML = state.profiles.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("");
  if (state.activeProfile) els.activeResearcher.value = state.activeProfile.id;
  renderTeamSelector();
}
function loadProfileIntoForm(profile) {
  if (!profile) return;
  state.activeProfile = profile;
  const record = profile.record;
  els.profileName.value = record?.name || profile.name;
  els.profileDiscipline.value = profile.discipline;
  els.profileText.value = record ? profileTextFromRecord(record) : profile.text;
  populateResearcherSelect();
  renderProfile();
}

// Demo personas (RCE Demo Lab) are illustrative, not real people. They are only
// mixed into the pool when ?demo=1 is set, so a real researcher is never shown a
// fictional collaborator during live testing.
const DEMO_MODE = new URLSearchParams(window.location.search).has("demo");

async function loadData() {
  // Show demo personas as a placeholder only until the real dataset arrives.
  state.profiles = recordsToProfiles(DEMO_RECORDS, "curated-demo");
  state.selectedTeamIds = state.profiles.slice(0, 3).map((profile) => profile.id);
  loadProfileIntoForm(state.profiles[0]);
  renderTeamIdeas();
  els.datasetStatus.textContent = "Loading the researcher dataset…";
  runConceptSearch();
  loadMeetingDemo();

  const paths = [
    "./data/researcher-profiles.json",
  ];
  const failedPaths = [];
  for (const path of paths) {
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) {
        failedPaths.push(`${path} (${res.status})`);
        continue;
      }
      const data = await res.json();
      const records = Array.isArray(data.profiles) ? data.profiles : [];
      if (!records.length) {
        failedPaths.push(`${path} (empty profiles)`);
        continue;
      }
      const expanded = recordsToProfiles(records, "dataset");
      // Real researchers only. Demo personas are never mixed into real
      // recommendations unless explicitly requested with ?demo=1.
      state.profiles = DEMO_MODE
        ? [...recordsToProfiles(DEMO_RECORDS, "curated-demo"), ...expanded]
        : expanded;
      els.datasetStatus.textContent = DEMO_MODE
        ? `${state.profiles.length} profiles indexed · ${DEMO_RECORDS.length} demo personas + ${expanded.length} researchers (demo mode).`
        : `${expanded.length} researchers indexed.`;
      state.selectedTeamIds = state.profiles.slice(0, 3).map((profile) => profile.id);
      loadProfileIntoForm(state.profiles[0]);
      renderTeamIdeas();
      runConceptSearch();
      return;
    } catch (error) {
      failedPaths.push(`${path} (${error?.message || "fetch failed"})`);
    }
  }
  // Real dataset unavailable: fall back to clearly-labeled demo personas so the
  // app still renders, but make it unmistakable that these are not real people.
  els.datasetStatus.textContent =
    `⚠ Showing ${DEMO_RECORDS.length} demo personas only — the researcher dataset could not be loaded ` +
    `(${failedPaths.join("; ") || "no paths attempted"}). These are illustrative examples, not real people.`;
}

/* ============================================================
   EVENTS
   ============================================================ */
els.navLinks.forEach((t) => t.addEventListener("click", () => activateScreen(t.dataset.screen)));
els.activeResearcher.addEventListener("change", loadActiveRecord);
els.loadDemo.addEventListener("click", () => {
  els.profileName.value = "Dr. Maya Chen";
  els.profileDiscipline.value = "Neuroscience and distributed systems";
  els.profileText.value = "Research on state transitions under uncertainty, decentralized information routing, network adaptation, and noisy feedback loops. Publications compare neural signal transmission with fault tolerant communication protocols and resource allocation under constraints.";
  analyzeProfile();
});
els.profileFiles.addEventListener("change", handleFiles);
els.analyzeProfile.addEventListener("click", () => analyzeProfile());
els.clearProfile.addEventListener("click", clearProfile);
els.exportBrief.addEventListener("click", exportBrief);
els.graphFocus.addEventListener("change", () => selectConcept(els.graphFocus.value));
els.conceptCanvas.addEventListener("click", (e) => {
  const rect = els.conceptCanvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const hit = state.graph.nodes.find((n) => Math.hypot(n.x - x, n.y - y) <= n.r + 6);
  if (hit) selectConcept(hit.id);
});
els.runSearch.addEventListener("click", runConceptSearch);
els.conceptQuery.addEventListener("keydown", (e) => { if (e.key === "Enter") runConceptSearch(); });
document.querySelectorAll(".example-query").forEach((b) => b.addEventListener("click", () => {
  els.conceptQuery.value = b.dataset.query;
  runConceptSearch();
}));
els.collabSort.addEventListener("change", () => { state.heroIndex = 0; renderMatchesView(rankMatches(state.activeProfile)); });
els.loadMeetingDemo.addEventListener("click", loadMeetingDemo);
els.analyzeMeeting.addEventListener("click", analyzeMeeting);
els.generateTeamIdeas?.addEventListener("click", renderTeamIdeas);
els.selectVisibleTeam?.addEventListener("click", selectTopTeamMatches);
els.clearTeam?.addEventListener("click", () => {
  state.selectedTeamIds = [];
  renderTeamSelector();
  renderTeamIdeas();
});
els.copyTeamBrief?.addEventListener("click", copyTeamBrief);
els.buildValidationQueue?.addEventListener("click", buildValidationQueue);
els.exportFeedback?.addEventListener("click", exportFeedbackLabels);
els.importFeedbackFile?.addEventListener("change", (e) => importFeedbackLabels(e.target.files?.[0]));
els.teamSelector?.addEventListener("change", (e) => {
  if (e.target.type !== "checkbox") return;
  const selected = new Set(state.selectedTeamIds);
  if (e.target.checked) selected.add(e.target.value);
  else selected.delete(e.target.value);
  state.selectedTeamIds = [...selected];
  updateTeamCount();
});

document.addEventListener("change", handleFeedbackInput);
document.addEventListener("input", handleFeedbackInput);
document.addEventListener("click", (e) => {
  if (e.target.id === "nextMatchBtn") {
    const total = rankMatches(state.activeProfile).length;
    if (total) { state.heroIndex = (state.heroIndex + 1) % total; renderMatchesView(rankMatches(state.activeProfile)); }
    return;
  }
  const inspect = e.target.closest(".inspect-match");
  if (!inspect) return;
  const profile = state.profiles.find((p) => p.id === inspect.dataset.id);
  if (!profile) return;
  els.activeResearcher.value = profile.id;
  state.activeProfile = profile;
  state.heroIndex = 0;
  if (profile.record) {
    els.profileName.value = profile.record.name;
    els.profileDiscipline.value = profile.discipline;
    els.profileText.value = profileTextFromRecord(profile.record);
  }
  renderProfile();
  activateScreen("matches");
});
window.addEventListener("resize", () => {
  if (document.querySelector("#screen-map").classList.contains("active")) renderGraph();
});

function handleFeedbackInput(e) {
  if (!e.target.classList.contains("feedback-input")) return;
  const panel = e.target.closest(".feedback-panel");
  const key = panel?.dataset.feedbackKey;
  const field = e.target.dataset.feedbackField;
  if (!key || !field) return;
  let context = {};
  try {
    context = JSON.parse(decodeURIComponent(panel.dataset.feedbackContext || "{}"));
  } catch { context = {}; }
  state.feedback.set(key, {
    ...(state.feedback.get(key) || {}),
    ...context,
    [field]: e.target.value,
    updated_at: new Date().toISOString(),
  });
  saveFeedback();
  renderFeedbackSummary();
}

loadStoredFeedback();
renderFeedbackSummary();
loadData();
