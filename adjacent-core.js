/* ============================================================
   ADJACENT · core logic
   Concept extraction, matching, graph + search engine.
   (Pure logic — no DOM. Rendering lives in adjacent-ui.js)
   ============================================================ */

const CONCEPT_LIBRARY = [
  "adaptation", "agent-based modeling", "causal inference", "climate adaptation",
  "complex systems", "constraints", "cooperation", "decentralized coordination",
  "decision support", "emergence", "energy transfer", "feedback loops",
  "fault tolerance", "information flow", "network optimization", "optimization",
  "policy evaluation", "resource allocation", "resilience", "risk",
  "spatial measurement", "state transitions", "structural health monitoring",
  "uncertainty", "urban infrastructure", "urban systems",
];

const CONCEPT_RULES = [
  { name: "adaptation", triggers: ["adaptation", "adaptive", "adjust", "response", "stressors"] },
  { name: "agent-based modeling", triggers: ["agent-based", "agent based", "multi-agent", "individual agents"] },
  { name: "causal inference", triggers: ["causal", "treatment effect", "counterfactual", "policy evaluation", "randomized"] },
  { name: "climate adaptation", triggers: ["climate adaptation", "climate", "fire ecology", "precipitation", "warming"] },
  { name: "complex systems", triggers: ["complex systems", "cascading", "interdependent", "system dynamics"] },
  { name: "constraints", triggers: ["constraint", "cost", "tradeoff", "penalty", "limited"] },
  { name: "decentralized coordination", triggers: ["decentralized", "distributed", "coordination", "multi-agent"] },
  { name: "decision support", triggers: ["decision support", "planning", "decision-making", "recommendation"] },
  { name: "emergence", triggers: ["emergence", "emergent", "collective behavior"] },
  { name: "energy transfer", triggers: ["energy transfer", "energy", "thermal", "power"] },
  { name: "feedback loops", triggers: ["feedback", "closed loop", "adaptive response", "monitoring"] },
  { name: "fault tolerance", triggers: ["fault tolerance", "fault tolerant", "robust", "failure", "damage detection"] },
  { name: "information flow", triggers: ["information flow", "communication", "signal", "routing", "transmission"] },
  { name: "network optimization", triggers: ["network optimization", "routing", "transportation network", "network analysis"] },
  { name: "optimization", triggers: ["optimization", "optimize", "optimal", "scheduling"] },
  { name: "policy evaluation", triggers: ["policy", "governance", "regulation", "public impact", "evaluation"] },
  { name: "resource allocation", triggers: ["resource allocation", "allocation", "supply chain", "capacity", "scarce"] },
  { name: "resilience", triggers: ["resilience", "resilient", "recovery", "robustness"] },
  { name: "risk", triggers: ["risk", "hazard", "uncertain", "vulnerability"] },
  { name: "spatial measurement", triggers: ["spatial", "geospatial", "gis", "satellite", "sensor"] },
  { name: "state transitions", triggers: ["state transition", "transition", "phase", "change over time"] },
  { name: "structural health monitoring", triggers: ["structural health", "damage detection", "vibration", "structural identification", "civil structures"] },
  { name: "uncertainty", triggers: ["uncertainty", "uncertain", "noise", "noisy", "bayesian", "stochastic"] },
  { name: "urban infrastructure", triggers: ["infrastructure", "built environment", "water systems", "transportation", "civil"] },
  { name: "urban systems", triggers: ["urban", "cities", "future cities", "neighborhood", "municipal"] },
];

const DEMO_RECORDS = [
  {
    id: "demo-neuro-routing",
    name: "Dr. Maya Chen",
    institution: "RCE Demo Lab",
    domains: ["neuroscience", "complex systems"],
    methods: ["network analysis", "modeling"],
    data_assets: ["sensor", "longitudinal"],
    institutional_profile:
      "Dr. Maya Chen studies neural signal transmission, state transitions under uncertainty, and adaptive routing in noisy biological networks.",
    concept_structure_hypotheses: ["Frames uncertainty as a routing and state-transition problem."],
    sources: { demo: { works: [{
      title: "Adaptive Neural Routing Under Noisy Feedback", year: 2025,
      concepts: ["Information flow", "Feedback loops", "State transitions", "Uncertainty"],
      summary: "Models how biological networks preserve signal quality when feedback is delayed or noisy.",
    }]}},
  },
  {
    id: "demo-distributed-systems",
    name: "Dr. Rafael Ortiz",
    institution: "RCE Demo Lab",
    domains: ["distributed computing", "infrastructure"],
    methods: ["optimization", "simulation"],
    data_assets: ["text corpus"],
    institutional_profile:
      "Dr. Rafael Ortiz works on fault tolerant network optimization, decentralized coordination, and resource allocation under noisy communication.",
    concept_structure_hypotheses: ["Treats uncertainty as a fault-tolerance and resource-allocation problem."],
    sources: { demo: { works: [{
      title: "Fault Tolerant Routing for Decentralized Systems", year: 2024,
      concepts: ["Fault tolerance", "Network optimization", "Information flow", "Resource allocation"],
      summary: "Optimizes routing when nodes fail and communication channels become unreliable.",
    }]}},
  },
  {
    id: "demo-urban-water",
    name: "Dr. Alana Reed",
    institution: "RCE Demo Lab",
    domains: ["urban infrastructure", "water"],
    methods: ["bayesian methods", "structural identification"],
    data_assets: ["sensor"],
    institutional_profile:
      "Dr. Alana Reed studies structural health monitoring for water infrastructure, cascading failure risk, and resilient urban systems.",
    concept_structure_hypotheses: ["Uses monitoring data to detect state changes in infrastructure systems."],
    sources: { demo: { works: [{
      title: "Bayesian Monitoring of Cascading Infrastructure Failure", year: 2025,
      concepts: ["Structural health monitoring", "Risk", "Resilience", "Urban infrastructure"],
      summary: "Detects early warning signals before infrastructure failures spread across connected systems.",
    }]}},
  },
  {
    id: "demo-climate-policy",
    name: "Dr. Priya Nair",
    institution: "RCE Demo Lab",
    domains: ["climate", "policy"],
    methods: ["causal inference", "geospatial"],
    data_assets: ["satellite", "administrative data"],
    institutional_profile:
      "Dr. Priya Nair evaluates climate adaptation policy using spatial measurement, causal inference, and resilience outcomes.",
    concept_structure_hypotheses: ["Connects climate stressors to measurable adaptation and policy decisions."],
    sources: { demo: { works: [{
      title: "Measuring Urban Climate Adaptation With Spatial Policy Data", year: 2024,
      concepts: ["Climate adaptation", "Policy evaluation", "Spatial measurement", "Resilience"],
      summary: "Compares adaptation interventions across neighborhoods using satellite and administrative data.",
    }]}},
  },
];

const METHOD_TERMS = [
  "bayesian methods", "causal inference", "deep learning", "econometric", "ethnography",
  "field study", "geospatial", "graph theory", "interviews", "machine learning",
  "mixed methods", "modeling", "natural language processing", "network analysis",
  "optimization", "randomized trial", "simulation", "statistical", "survey",
];

const DOMAIN_TERMS = [
  "aging", "agriculture", "biology", "climate", "education", "energy", "equity",
  "finance", "health", "infrastructure", "medicine", "neuroscience", "policy",
  "public health", "robotics", "supply chain", "transportation", "urban", "water",
];

const DATA_TERMS = [
  "administrative data", "archive", "cohort", "dataset", "electronic health records",
  "genomics", "images", "longitudinal", "registry", "satellite", "sensor",
  "survey data", "text corpus", "wearables",
];

const SYNONYM_GROUPS = [
  ["constraint", "cost", "penalty", "limitation", "tradeoff"],
  ["uncertainty", "noise", "ambiguity", "risk", "variance"],
  ["feedback", "feedback loop", "closed loop", "adaptive response"],
  ["network", "graph", "system", "infrastructure"],
  ["optimization", "allocation", "routing", "scheduling"],
  ["resilience", "fault tolerance", "robustness", "reliability"],
  ["information", "signal", "communication", "message"],
];

const STOP_WORDS = new Set([
  "about", "above", "across", "after", "again", "against", "also", "among", "analysis",
  "based", "between", "both", "could", "during", "each", "from", "have", "into", "more",
  "most", "other", "paper", "papers", "project", "research", "results", "study", "that",
  "their", "these", "this", "through", "using", "were", "will", "with", "within",
  "compare", "under", "fault", "information", "source", "title", "abstract", "journal",
  "pages", "centre", "along", "mathbb", "canadian", "alana", "lund",
]);

const state = {
  profiles: [],
  candidates: [],
  activeProfile: null,
  selectedTeamIds: [],
  files: [],
  graph: { nodes: [], edges: [] },
  selectedConcept: null,
  feedback: new Map(),
  heroIndex: 0,
};

const FEEDBACK_STORAGE_KEY = "research-connection-engine.feedback.v1";
const FEEDBACK_REASONS = [
  ["shared_problem", "Shared problem"],
  ["method_transfer", "Method transfer"],
  ["complementary_data", "Complementary data"],
  ["policy_or_practice_link", "Policy/practice link"],
  ["too_generic", "Too generic"],
  ["wrong_field", "Wrong field"],
  ["already_known", "Already known"],
  ["bad_source", "Bad source"],
  ["not_actionable", "Not actionable"],
];

function normalize(text) {
  return String(text || "").toLowerCase().replace(/[^\w\s-]/g, " ").replace(/\s+/g, " ").trim();
}
function uniq(items) { return [...new Set(items.filter(Boolean))]; }
function titleCase(text) {
  return String(text || "").split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function tokenize(text) {
  return normalize(text).split(" ").filter((w) => w.length > 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));
}
function keywordCandidates(text, limit = 18, extraStops = []) {
  if (window.ResearchMatcher?.keywordCandidates) return window.ResearchMatcher.keywordCandidates(text, limit, extraStops);
  const counts = new Map();
  for (const word of tokenize(text)) counts.set(word, (counts.get(word) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([w]) => w);
}
function safeId(text) {
  return normalize(text).replace(/\s+/g, "-") || "unknown";
}
function pairId(a, b) {
  return [safeId(a?.name || a?.id), safeId(b?.name || b?.id)].sort().join("::");
}
function emptyFeedback(active, profile, match = null) {
  return {
    pair_id: pairId(active, profile),
    researchers: [active?.name || "Unknown researcher", profile?.name || "Unknown researcher"],
    useful_intro: "",
    reason: "",
    confidence: "",
    note: "",
    reviewer_role: "local_reviewer",
    updated_at: "",
    score: match?.score == null ? null : Number(match.score.toFixed ? match.score.toFixed(4) : match.score),
    score_label: match?.explanation?.scoreLabel || "",
    confidence_band: match?.confidenceBand || "promising signal",
    collaboration_type: match?.collaborationType || "",
    shared_ground: match?.explanation?.shared || match?.sharedTerms?.map((item) => item.term) || [],
    productive_asymmetry: match?.explanation?.stretch || [],
    validation_flags: match?.validationFlags || [],
  };
}
function feedbackFor(active, profile, match = null) {
  const key = pairId(active, profile);
  return { ...emptyFeedback(active, profile, match), ...(state.feedback.get(key) || {}) };
}
function feedbackEntries() {
  return [...state.feedback.values()]
    .filter((entry) => entry.useful_intro || entry.reason || entry.confidence || entry.note)
    .sort((a, b) => String(a.pair_id).localeCompare(String(b.pair_id)));
}
function saveFeedback() {
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedbackEntries()));
  } catch { /* localStorage can be unavailable in locked-down browsers */ }
}
function loadStoredFeedback() {
  try {
    const records = JSON.parse(localStorage.getItem(FEEDBACK_STORAGE_KEY) || "[]");
    for (const record of Array.isArray(records) ? records : []) {
      if (record?.pair_id) state.feedback.set(record.pair_id, record);
    }
  } catch {
    state.feedback = new Map();
  }
}
function canonicalConceptsFromText(text, record = null) {
  const sources = record?.sources || {};
  const workText = Object.values(sources)
    .flatMap((s) => s.works || [])
    .map((w) => [w.title, w.summary, w.abstract, (w.concepts || []).join(" ")].filter(Boolean).join(" "))
    .join(" ");
  const haystack = normalize([
    text, workText,
    record?.concept_structure_hypotheses?.join(" "),
    record?.methods?.join(" "), record?.domains?.join(" "), record?.data_assets?.join(" "),
  ].filter(Boolean).join(" "));
  const concepts = CONCEPT_RULES
    .filter((rule) => rule.triggers.some((t) => haystack.includes(normalize(t))))
    .map((rule) => rule.name);
  const methodConcepts = (record?.methods || []).map(normalize).filter((t) => CONCEPT_LIBRARY.includes(t));
  const domainConcepts = (record?.domains || []).map(normalize).filter((t) => CONCEPT_LIBRARY.includes(t));
  return uniq([...concepts, ...methodConcepts, ...domainConcepts]).slice(0, 14);
}
function findTerms(text, terms) {
  const haystack = normalize(text);
  return terms.filter((term) => haystack.includes(term));
}
function profileTextFromRecord(record) {
  const sources = record.sources || {};
  const works = Object.values(sources).flatMap((s) => s.works || []).map((w) =>
    [w.title, w.venue || w.journal, w.summary || w.abstract, w.concepts?.join(", ")].filter(Boolean).join(" - "));
  return [
    record.institutional_profile || record.research_text,
    record.concept_terms?.length ? `Concept terms: ${record.concept_terms.join(", ")}` : "",
    record.methods?.length ? `Methods: ${record.methods.join(", ")}` : "",
    record.domains?.length ? `Domains: ${record.domains.join(", ")}` : "",
    record.data_assets?.length ? `Data assets: ${record.data_assets.join(", ")}` : "",
    record.concept_structure_hypotheses?.length ? `Concept structure hypotheses: ${record.concept_structure_hypotheses.join(" ")}` : "",
    works.length ? `Representative works:\n${works.slice(0, 10).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
}
function extractProfile({ name, discipline, text, source = "user", record = null }) {
  const merged = [text, state.files.map((f) => f.text).join("\n")].join("\n");
  const recordConcepts = record?.concept_terms || [];
  const recordMethods = record?.methods || [];
  const recordDomains = record?.domains || [];
  const recordData = record?.data_assets || [];
  const explicitConcepts = recordConcepts.map(normalize).filter((t) => CONCEPT_LIBRARY.includes(t));
  const profileStops = normalize([name, record?.name].filter(Boolean).join(" ")).split(" ").filter((part) => part.length > 2);
  const topics = keywordCandidates(merged, 24, profileStops);
  const concepts = uniq([...canonicalConceptsFromText(merged, record), ...explicitConcepts, ...topics.slice(0, 8)]).slice(0, 14);
  const methods = uniq([...findTerms(merged, METHOD_TERMS), ...recordMethods.map(normalize)]).slice(0, 12);
  const domains = uniq([...findTerms(merged, DOMAIN_TERMS), ...recordDomains.map(normalize), discipline ? normalize(discipline) : ""]).slice(0, 12);
  const dataAssets = uniq([...findTerms(merged, DATA_TERMS), ...recordData.map(normalize)]).slice(0, 8);
  return {
    id: record?.id || `custom-${Date.now()}`,
    name: name.trim() || record?.name || "Unnamed researcher",
    discipline: discipline.trim() || domains[0] || record?.institution || "Unknown discipline",
    text: merged, source, concepts, methods, domains, dataAssets,
    keywords: topics, record,
  };
}
function termVector(profile) {
  const weighted = [
    ...profile.concepts.flatMap((t) => [t, t]),
    ...profile.methods, ...profile.domains, ...profile.dataAssets,
  ];
  const counts = new Map();
  for (const term of weighted.map(normalize)) counts.set(term, (counts.get(term) || 0) + 1);
  return counts;
}
function cosine(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (const v of a.values()) magA += v * v;
  for (const v of b.values()) magB += v * v;
  for (const [k, v] of a.entries()) dot += v * (b.get(k) || 0);
  return magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
}
function intersection(a, b) {
  const bSet = new Set(b.map(normalize));
  return uniq(a).filter((i) => bSet.has(normalize(i)));
}
function difference(a, b) {
  const bSet = new Set(b.map(normalize));
  return uniq(a).filter((i) => !bSet.has(normalize(i)));
}
function disciplineDistance(a, b) {
  const overlap = intersection(a.domains, b.domains).length;
  const total = uniq([...a.domains, ...b.domains]).length || 1;
  return 1 - overlap / total;
}
function sentenceEvidence(profile, terms = []) {
  const sentences = String(profile.text || "").replace(/\s+/g, " ").split(/(?<=[.!?])\s+/).filter((s) => s.length > 40);
  const nt = terms.map(normalize);
  return (sentences.find((s) => nt.some((t) => normalize(s).includes(t))) || sentences[0] ||
    `${profile.name}'s profile contains related research language, but no clean source sentence was available.`).slice(0, 260);
}
function workEvidence(profile, terms = []) {
  const works = Object.values(profile.record?.sources || {}).flatMap((s) => s.works || []).filter(Boolean);
  const nt = terms.map(normalize);
  const scored = works.map((work) => {
    const text = normalize([work.title, work.summary, work.abstract, (work.concepts || []).join(" ")].filter(Boolean).join(" "));
    const score = nt.reduce((sum, t) => sum + (text.includes(t) ? 1 : 0), 0);
    return { work, score };
  });
  const best = scored.sort((a, b) => b.score - a.score)[0]?.work;
  if (!best) return sentenceEvidence(profile, terms);
  const conceptText = best.concepts?.length ? ` Concepts: ${best.concepts.slice(0, 4).join(", ")}.` : "";
  const year = best.year ? ` (${best.year})` : "";
  return { title: `${best.title}${year}`, detail: (best.summary || conceptText.trim() || "").slice(0, 200) };
}
function explainMatch(a, b, score) {
  const shared = intersection([...a.concepts, ...a.methods, ...a.domains], [...b.concepts, ...b.methods, ...b.domains]).slice(0, 5);
  const stretch = uniq([...difference(b.methods, a.methods), ...difference(b.domains, a.domains), ...difference(b.concepts, a.concepts)]).slice(0, 4);
  const firstShared = shared[0] || intersection(a.concepts, b.concepts)[0] || "a related systems problem";
  const firstStretch = stretch[0] || "a complementary evidence base";
  const evidenceTerms = uniq([firstShared, ...shared, ...intersection(a.concepts, b.concepts)]).slice(0, 4);
  return {
    shared, stretch,
    sharedConcept: firstShared,
    evidenceA: workEvidence(a, evidenceTerms),
    evidenceB: workEvidence(b, evidenceTerms),
    prompt: `Compare how each of you defines ${firstShared} — what evidence would validate it, and where ${firstStretch} could change the method.`,
    text: `${b.name} adds ${firstStretch}, making this a concrete cross-discipline conversation rather than a keyword match.`,
    scoreLabel: `${Math.round(score * 100)}%`,
    scorePct: Math.round(score * 100),
  };
}
function rankMatches(active, pool = state.profiles) {
  if (!active) return [];
  if (window.ResearchMatcher?.rankMatches) return window.ResearchMatcher.rankMatches(active, pool);
  // matching-engine.js is the single source of truth for scoring. If it failed to
  // load, fail loudly instead of silently falling back to a different, weaker
  // algorithm whose scores would not match the validated engine or the evaluator.
  console.error("ResearchMatcher engine unavailable — matching-engine.js must load before adjacent-core.js.");
  const status = typeof document !== "undefined" && document.querySelector("#datasetStatus");
  if (status) status.textContent = "⚠ Matching engine (matching-engine.js) failed to load. Reload the page; matches are unavailable until it loads.";
  return [];
}
function fieldsApart(a, b) {
  if (!a || !b) return 1;
  return Math.max(1, Math.min(5, Math.round(disciplineDistance(a, b) * 4) + 1));
}
function selectedTeamProfiles(ids = state.selectedTeamIds) {
  const selectedIds = new Set(ids);
  return state.profiles.filter((profile) => selectedIds.has(profile.id));
}
function groupTermCounts(profiles, getter) {
  const counts = new Map();
  for (const profile of profiles) {
    for (const term of uniq(getter(profile).map(normalize))) {
      if (!term) continue;
      if (!counts.has(term)) counts.set(term, []);
      counts.get(term).push(profile);
    }
  }
  return counts;
}
function mostSharedTerms(profiles, limit = 6) {
  return [...groupTermCounts(profiles, (p) => [...p.concepts, ...p.methods, ...p.domains]).entries()]
    .filter(([, owners]) => owners.length > 1)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term]) => term);
}
function distinctiveAdditions(profiles, anchorProfiles = []) {
  const anchorTerms = new Set(anchorProfiles.flatMap((profile) => [
    ...profile.concepts,
    ...profile.methods,
    ...profile.domains,
    ...profile.dataAssets,
  ]).map(normalize));
  return uniq(profiles.flatMap((profile) => [
    ...profile.methods,
    ...profile.dataAssets,
    ...profile.domains,
    ...profile.concepts,
  ]).map(normalize).filter((term) => term && !anchorTerms.has(term))).slice(0, 8);
}
function pairCollaborationIdea(a, b, index) {
  const match = rankMatches(a, [b])[0];
  const shared = match?.explanation?.shared?.length
    ? match.explanation.shared
    : intersection([...a.concepts, ...a.methods, ...a.domains], [...b.concepts, ...b.methods, ...b.domains]).slice(0, 5);
  const bridge = shared[0] || a.concepts[0] || b.concepts[0] || "adjacent research problem";
  const additions = match?.explanation?.stretch?.length
    ? match.explanation.stretch
    : distinctiveAdditions([b], [a]).slice(0, 5);
  const reverseAdditions = distinctiveAdditions([a], [b]).slice(0, 4);
  const score = match?.score || (cosine(termVector(a), termVector(b)) * 0.55 + disciplineDistance(a, b) * 0.25);
  const prompt = match?.explanation?.prompt ||
    `Start with ${bridge}: compare assumptions, data, and what ${additions[0] || "a complementary evidence base"} would add.`;
  return {
    id: `pair-${a.id}-${b.id}-${index}`,
    type: "pair",
    title: `${titleCase(bridge)} Across ${titleCase(a.discipline)} + ${titleCase(b.discipline)}`,
    score,
    researchers: [a, b],
    shared,
    additions: uniq([...additions, ...reverseAdditions]).slice(0, 6),
    prompt,
    rationale: `${a.name} and ${b.name} have enough conceptual overlap to make the first conversation concrete, but different enough methods, data, or domains to create an interdisciplinary project.`,
  };
}
function generateInterdisciplinaryCollaborations(profiles) {
  const selected = uniq(profiles).filter(Boolean);
  if (selected.length < 2) return [];

  const ideas = [];
  for (let i = 0; i < selected.length; i += 1) {
    for (let j = i + 1; j < selected.length; j += 1) {
      ideas.push(pairCollaborationIdea(selected[i], selected[j], ideas.length));
    }
  }

  if (selected.length > 2) {
    const shared = mostSharedTerms(selected, 8);
    const bridge = shared[0] || selected[0].concepts[0] || "shared research problem";
    const additions = distinctiveAdditions(selected, []).slice(0, 8);
    ideas.unshift({
      id: `team-${selected.map((p) => p.id).join("-")}`,
      type: "team",
      title: `${titleCase(bridge)} Working Group`,
      score: Math.min(1, 0.42 + shared.length * 0.05 + Math.min(additions.length, 8) * 0.025),
      researchers: selected,
      shared,
      additions,
      prompt: `Define ${bridge} in each field, then choose one pilot dataset, one method transfer, and one fundable outcome.`,
      rationale: `This group has ${shared.length || "some"} shared bridge signal${shared.length === 1 ? "" : "s"} and a wider spread of methods, data assets, and domains than a simple two-person match.`,
    });
  }

  return ideas
    .sort((a, b) => b.score - a.score)
    .slice(0, selected.length > 2 ? 8 : 4);
}

/* ---- graph (pure) ---- */
function buildGraphProfiles() {
  const active = state.activeProfile;
  const matches = active ? rankMatches(active).slice(0, 8).map((m) => m.profile) : state.profiles.slice(0, 9);
  return uniq([active, ...matches].filter(Boolean));
}
function conceptsAreNeighbors(a, b) {
  const pair = [normalize(a), normalize(b)];
  return SYNONYM_GROUPS.some((g) => pair.every((t) => g.some((gt) => t.includes(normalize(gt)) || normalize(gt).includes(t))));
}
function computeConceptGraph() {
  const profiles = buildGraphProfiles();
  const conceptCounts = new Map();
  const conceptProfiles = new Map();
  for (const profile of profiles) {
    for (const concept of profile.concepts.slice(0, 14)) {
      const key = normalize(concept);
      conceptCounts.set(key, (conceptCounts.get(key) || 0) + 1);
      if (!conceptProfiles.has(key)) conceptProfiles.set(key, []);
      conceptProfiles.get(key).push(profile);
    }
  }
  const concepts = [...conceptCounts.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 24)
    .map(([id, count], index) => ({ id, label: titleCase(id), count, index, profiles: conceptProfiles.get(id) || [] }));
  const edges = [];
  for (let i = 0; i < concepts.length; i += 1) {
    for (let j = i + 1; j < concepts.length; j += 1) {
      const sharedResearchers = intersection(
        concepts[i].profiles.map((p) => p.name),
        concepts[j].profiles.map((p) => p.name),
      );
      const semanticNeighbor = conceptsAreNeighbors(concepts[i].id, concepts[j].id);
      if (sharedResearchers.length >= 2 || semanticNeighbor) {
        edges.push({ from: concepts[i].id, to: concepts[j].id, weight: sharedResearchers.length + (semanticNeighbor ? 1 : 0) });
      }
    }
  }
  return { nodes: concepts, edges: edges.sort((a, b) => b.weight - a.weight).slice(0, 28) };
}
function recordsToProfiles(records, source) {
  return records.map((record) => extractProfile({
    name: record.name,
    discipline: [record.domains?.[0], record.institution].filter(Boolean).join(", "),
    text: profileTextFromRecord(record), source, record,
  }));
}
