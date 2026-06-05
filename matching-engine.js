(function () {
  "use strict";

  const STOP_WORDS = new Set(`
    a an and are as at be by for from has have in into is it its of on or our the their this to
    using use used with within without across through about among between both each more most other
    research researcher researchers study studies paper papers project projects result results work works
    university waterloo uwaterloo canadian canada professor associate assistant adjunct department faculty
    centre center email phone selected publications publication journal conference course courses students
    student award awards information location office page pages group based data science sciences scientific
    analysis analyze analyses model models method methods approach approaches application applications
    development developed developing new novel important including includes include associated currently
    seeking accept accepting graduate undergraduate teaching taught website contact biography education
    degree degrees phd ph d ext extension located areas interests news media google scholar chair director
    school institute institution member senior bachelor master applied
  `.split(/\s+/).filter(Boolean));

  const BROAD_TERMS = new Set(`
    energy water engineering city cities urban infrastructure sustainability resilience climate policy
    health public social change future transport transportation governance canada canadian waterloo
    toronto ontario online science systems data model models approach approaches development research
    analysis study studies design planning system network human environment impact theory review learning
    environmental covid covid-19 coronavirus pandemic sars-cov-2 disease outbreak high burden countries
    country regional global international national local general framework factors context related various
    particular based
  `.split(/\s+/).filter(Boolean));

  // OpenAlex level-0 root disciplines: real concepts but too broad to be a bridge.
  const ROOT_DISCIPLINES = new Set(`
    art biology business chemistry economics engineering geography geology history mathematics medicine
    philosophy physics psychology sociology
  `.split(/\s+/).filter(Boolean).concat(["computer science", "environmental science", "materials science", "political science"]));

  // OpenAlex disambiguation artifacts (specific strings, not topics).
  const CONCEPT_NOISE = new Set(["identification biology", "benchmark surveying", "nasa deep space network"]);

  // Topical-coincidence tokens: a shared COVID paper is metadata noise, not a bridge.
  const COINCIDENTAL_TOKENS = new Set(["coronavirus", "covid", "covid-19", "pandemic", "sars-cov-2", "sars"]);
  const CONCEPT_COMMON_FRACTION = 0.13; // drop concepts shared by >13% of the corpus

  function isUsefulConcept(concept) {
    const parts = concept.split(" ").filter((part) => part && !/^[0-9-]+$/.test(part));
    if (!parts.length) return false;
    if (parts.some((part) => COINCIDENTAL_TOKENS.has(part))) return false;
    if (parts.every((part) => BROAD_TERMS.has(part))) return false;
    return true;
  }

  const BOILERPLATE_FRAGMENTS = [
    "assistant uwaterloo",
    "website taught",
    "graduate accepting",
    "accepting graduate",
    "google scholar",
    "senior member",
    "bachelor applied",
    "master applied",
    "united states",
    "contact information",
    "phone email",
    "office location",
    "areas graduate",
    "recent taught",
    "selected publications",
    "principal investigator funded",
    "available link",
  ];

  const METHODISH = new Set(`
    bayesian methods structural identification optimization simulation gis spatial analysis econometrics
    machine learning data visualization participatory design interviews survey modeling remote sensing
    policy analysis systems engineering causal inference deep learning network analysis ethnography
  `.split(/\s+/).filter(Boolean));

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function titleCase(text) {
    return String(text || "")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  }

  function uniq(items) {
    return [...new Set(items.filter(Boolean))];
  }

  function l2Cosine(a, b) {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (const value of a.values()) magA += value * value;
    for (const value of b.values()) magB += value * value;
    for (const [key, value] of a.entries()) dot += value * (b.get(key) || 0);
    return magA && magB ? dot / (Math.sqrt(magA) * Math.sqrt(magB)) : 0;
  }

  function setIntersection(a, b) {
    const bSet = new Set([...b].map(normalize));
    return [...a].map(normalize).filter((item) => bSet.has(item));
  }

  function setUnion(a, b) {
    return new Set([...a, ...b].map(normalize).filter(Boolean));
  }

  function profileStopWords(profile) {
    return new Set(
      normalize(profile?.name || profile?.record?.name || "")
        .split(" ")
        .filter((part) => part.length > 2),
    );
  }

  function cleanInstitutionalText(text) {
    return String(text || "")
      .replace(/\b[\w.+-]+@[\w.-]+\b/g, " ")
      .replace(/\b\d{3}[- ]\d{3}[- ]\d{4}\b/g, " ")
      .split(/\b(?:Teaching\*?|Courses taught|Education|Selected\/Recent Publications|Selected Publications|In The News|Graduate studies)\b/i)[0];
  }

  function profileRecord(profile) {
    return profile?.record || profile || {};
  }

  function sourceCompatibility(record, source) {
    const anchor = normalize([
      cleanInstitutionalText(record?.institutional_profile || record?.research_text || ""),
      (record?.methods || []).join(" "),
      (record?.domains || []).join(" "),
      (record?.data_assets || []).join(" "),
    ].filter(Boolean).join(" "));
    const concepts = (source?.concepts || []).map(normalize).filter(Boolean);
    if (!anchor || !concepts.length) return 0.85;
    const anchorTokens = new Set(tokens(anchor));
    const overlap = concepts.some((concept) => {
      if (anchor.includes(concept)) return true;
      const conceptTokens = concept.split(" ").filter((token) => token.length > 3 && !BROAD_TERMS.has(token));
      return conceptTokens.some((token) => anchorTokens.has(token));
    });
    return overlap ? 1 : 0.32;
  }

  function sourceTextParts(profile) {
    const record = profileRecord(profile);
    if (!record || !Object.keys(record).length) return [{ kind: "profile", text: profile?.text || "" }];
    const parts = [];
    if (record.institutional_profile) parts.push({ kind: "profile", text: cleanInstitutionalText(record.institutional_profile) });
    if (!parts.length && record.research_text) parts.push({ kind: "profile", text: cleanInstitutionalText(record.research_text) });
    const sources = record.sources || {};
    for (const [sourceKey, source] of Object.entries(sources)) {
      const trust = sourceCompatibility(record, source);
      for (const work of source?.works || []) {
        const text = [
          work.title,
          work.summary,
          work.abstract,
          work.venue,
          work.journal,
          (work.concepts || []).join(" "),
        ].filter(Boolean).join(" ");
        if (text) parts.push({ kind: "work", text, work, trust, source: sourceKey });
      }
      if (source?.concepts?.length) parts.push({ kind: "source-concepts", text: source.concepts.join(" "), trust, source: sourceKey });
    }
    if (!parts.length) parts.push({ kind: "profile", text: profile?.text || record.research_text || "" });
    return parts;
  }

  function tokens(text, extraStops = new Set()) {
    return normalize(text)
      .split(" ")
      .filter((token) =>
        token.length > 3 &&
        !/^\d+$/.test(token) &&
        !STOP_WORDS.has(token) &&
        !extraStops.has(token) &&
        !/^[0-9-]+$/.test(token)
      );
  }

  function isBadPhrase(parts) {
    const phrase = parts.join(" ");
    if (!phrase || parts.some((part) => STOP_WORDS.has(part))) return true;
    // Reject repeated-word n-gram artifacts ("environmental planning environmental").
    if (new Set(parts).size !== parts.length) return true;
    // Reject topical-coincidence phrases ("syndrome coronavirus sars-cov-2").
    if (parts.some((part) => COINCIDENTAL_TOKENS.has(part))) return true;
    if (BOILERPLATE_FRAGMENTS.some((fragment) => phrase.includes(fragment))) return true;
    if (parts.length === 1 && BROAD_TERMS.has(parts[0])) return true;
    if (parts.every((part) => BROAD_TERMS.has(part))) return true;
    if (parts.length === 2 && BROAD_TERMS.has(parts[0]) && BROAD_TERMS.has(parts[1])) return true;
    return false;
  }

  function addCount(counts, term, value) {
    const clean = normalize(term);
    const parts = clean.split(" ").filter(Boolean);
    if (!parts.length || isBadPhrase(parts)) return;
    counts.set(clean, (counts.get(clean) || 0) + value);
  }

  function featureCounts(profile) {
    const counts = new Map();
    const extraStops = profileStopWords(profile);
    for (const part of sourceTextParts(profile)) {
      const trust = part.trust == null ? 1 : part.trust;
      const sourceWeight = (part.kind === "work" ? 1.2 : 1) * trust;
      const sentences = String(part.text || "").split(/[.!?;:\n]+/);
      for (const sentence of sentences) {
        const words = tokens(sentence, extraStops);
        if (!words.length) continue;
        for (const word of words) addCount(counts, word, part.kind === "work" ? 0.35 : 0.25);
        for (const [size, weight] of [[2, 1.2], [3, 1.7]]) {
          for (let index = 0; index <= words.length - size; index += 1) {
            addCount(counts, words.slice(index, index + size).join(" "), weight * sourceWeight);
          }
        }
      }
    }
    const record = profileRecord(profile);
    for (const term of profile?.methods || record.methods || []) addCount(counts, term, 3);
    for (const term of profile?.dataAssets || record.data_assets || []) addCount(counts, term, 2.2);
    for (const term of profile?.domains || record.domains || []) addCount(counts, term, 1.2);
    for (const term of profile?.concepts || record.concept_terms || []) addCount(counts, term, 0.65);
    for (const term of profile?.keywords || []) addCount(counts, term, 0.45);
    return counts;
  }

  function conceptSet(profile) {
    // OpenAlex author- and work-level concept tags already in the seed data, minus
    // parenthetical disambiguation artifacts, root disciplines, and known noise.
    const sources = profileRecord(profile).sources || {};
    const concepts = new Set();
    for (const source of Object.values(sources)) {
      const raw = [...(source?.concepts || [])];
      for (const work of source?.works || []) raw.push(...(work.concepts || []));
      for (const item of raw) {
        if (String(item).includes("(")) continue;
        const concept = normalize(item);
        if (
          concept &&
          concept.length > 2 &&
          !ROOT_DISCIPLINES.has(concept) &&
          !CONCEPT_NOISE.has(concept) &&
          isUsefulConcept(concept)
        ) {
          concepts.add(concept);
        }
      }
    }
    return concepts;
  }

  function buildCorpusModel(profiles) {
    const counts = profiles.map(featureCounts);
    const docFreq = new Map();
    for (const doc of counts) {
      for (const term of doc.keys()) docFreq.set(term, (docFreq.get(term) || 0) + 1);
    }
    const size = Math.max(profiles.length, 1);
    const vectors = counts.map((doc) => {
      const weighted = [];
      for (const [term, count] of doc.entries()) {
        const df = docFreq.get(term) || 0;
        const idf = Math.log((size + 1) / (df + 1)) + 1;
        const phraseBoost = term.includes(" ") ? 1.25 : 1;
        const commonPenalty = df / size > 0.35 ? 0.25 : 1;
        weighted.push([(1 + Math.log(count)) * idf * phraseBoost * commonPenalty, term]);
      }
      weighted.sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1]));
      return new Map(weighted.slice(0, 160).map(([weight, term]) => [term, weight]));
    });
    const conceptSets = profiles.map(conceptSet);
    const conceptDf = new Map();
    for (const set of conceptSets) {
      for (const concept of set) conceptDf.set(concept, (conceptDf.get(concept) || 0) + 1);
    }
    return { profiles, counts, docFreq, vectors, size, conceptSets, conceptDf };
  }

  function specificConcepts(model, index) {
    // Drop corpus-frequent (institute-wide) concepts: weak bridges.
    const set = new Set();
    for (const concept of model.conceptSets[index]) {
      if ((model.conceptDf.get(concept) || 0) / model.size <= CONCEPT_COMMON_FRACTION) set.add(concept);
    }
    return set;
  }

  function conceptOverlap(model, activeIndex, profileIndex) {
    const a = specificConcepts(model, activeIndex);
    const b = specificConcepts(model, profileIndex);
    const shared = [...a].filter((concept) => b.has(concept)).sort();
    if (!a.size || !b.size || !shared.length) return { signal: 0, shared };
    return { signal: shared.length / Math.sqrt(a.size * b.size), shared };
  }

  function sortedTopWeights(vector, limit = 20) {
    return [...vector.values()].sort((a, b) => b - a).slice(0, limit).reduce((sum, value) => sum + value, 0) || 1;
  }

  function sharedTerms(model, activeIndex, profileIndex, limit = 10) {
    const a = model.vectors[activeIndex];
    const b = model.vectors[profileIndex];
    const terms = [];
    for (const [term, value] of a.entries()) {
      if (!b.has(term)) continue;
      const df = model.docFreq.get(term) || 0;
      if (df / model.size > 0.32) continue;
      const parts = term.split(" ");
      if (parts.length === 1 && BROAD_TERMS.has(parts[0])) continue;
      terms.push({ term, weight: Math.min(value, b.get(term)), df });
    }
    return terms.sort((x, y) => y.weight - x.weight || x.term.localeCompare(y.term)).slice(0, limit);
  }

  function normSet(items = []) {
    return new Set(items.map(normalize).filter(Boolean));
  }

  function structuredSets(profile) {
    const record = profileRecord(profile);
    return {
      methods: normSet(profile?.methods?.length ? profile.methods : record.methods || []),
      domains: normSet(profile?.domains?.length ? profile.domains : record.domains || []),
      data: normSet(profile?.dataAssets?.length ? profile.dataAssets : record.data_assets || []),
    };
  }

  function setDifference(a, b) {
    return [...a].filter((item) => !b.has(item));
  }

  function scorePair(model, activeIndex, profileIndex) {
    const active = model.profiles[activeIndex];
    const profile = model.profiles[profileIndex];
    const aVector = model.vectors[activeIndex];
    const bVector = model.vectors[profileIndex];
    const similarity = l2Cosine(aVector, bVector);
    const shared = sharedTerms(model, activeIndex, profileIndex, 10);
    const sharedSignal = shared.slice(0, 6).reduce((sum, item) => sum + item.weight, 0) /
      ((sortedTopWeights(aVector, 20) + sortedTopWeights(bVector, 20)) / 2);

    const aSets = structuredSets(active);
    const bSets = structuredSets(profile);
    const methodUnion = setUnion(aSets.methods, bSets.methods);
    const methodOverlap = setIntersection(aSets.methods, bSets.methods).length;
    const methodAlignment = methodUnion.size ? methodOverlap / Math.max(2, methodUnion.size) : 0;
    const domainUnion = setUnion(aSets.domains, bSets.domains);
    const domainOverlap = setIntersection(aSets.domains, bSets.domains).length;
    const domainSimilarity = domainUnion.size ? domainOverlap / domainUnion.size : 0;
    const distance = 1 - domainSimilarity;

    const evidenceUnion = setUnion(new Set([...aSets.methods, ...aSets.data]), new Set([...bSets.methods, ...bSets.data]));
    const evidenceDelta = [
      ...setDifference(aSets.methods, bSets.methods),
      ...setDifference(bSets.methods, aSets.methods),
      ...setDifference(aSets.data, bSets.data),
      ...setDifference(bSets.data, aSets.data),
    ];
    const complementarity = evidenceUnion.size ? Math.min(evidenceDelta.length / Math.max(4, evidenceUnion.size), 1) : 0;

    const { signal: conceptSignal, shared: conceptShared } = conceptOverlap(model, activeIndex, profileIndex);
    const knownConnection = sharedWorkTitles(active, profile);

    // Bridge-potential objective (mirrors tools/synergy_experiment.py). A useful NEW
    // collaboration needs real shared ground (specific concepts to talk about) AND
    // generative difference (different fields/data). common_ground is the gate;
    // generativity + the method×complementarity synergy term are the payoff. Lexical
    // cosine, which used to dominate at 0.55 and over-rewarded same-field pairs, is
    // now a minor backup inside common_ground.
    const commonGround = Math.min(0.7 * conceptSignal + 0.3 * sharedSignal, 0.30);
    const hasGround = conceptSignal > 0 || sharedSignal >= 0.06 ? 1.0 : 0.2;
    const synergy = methodAlignment * complementarity;
    let rawScore = hasGround * (commonGround * (0.35 + 0.5 * distance + 0.4 * complementarity) + 1.0 * synergy);
    if (knownConnection.length) rawScore *= 0.58;
    const score = 1 - Math.exp(-rawScore * 2.7);

    const hasShared = shared.length > 0 || conceptShared.length > 0;
    const flags = validationFlags(shared, sharedSignal, methodAlignment, complementarity, knownConnection, conceptSignal, conceptShared);
    return {
      profile,
      similarity,
      distance,
      score,
      confidenceBand: confidenceBand(score, flags),
      validationFlags: flags,
      sharedSpecificity: sharedSignal,
      conceptOverlap: conceptSignal,
      conceptShared,
      methodAlignment,
      complementarity,
      knownConnection,
      sharedTerms: shared,
      collaborationType: collaborationType(methodAlignment, complementarity, distance, hasShared),
      explanation: explainMatch(model, activeIndex, profileIndex, score, shared, complementarity, methodAlignment, distance, knownConnection, conceptShared),
    };
  }

  function collaborationType(methodAlignment, complementarity, distance, hasShared) {
    const has = Array.isArray(hasShared) ? hasShared.length > 0 : Boolean(hasShared);
    if (methodAlignment >= 0.18 && distance >= 0.55) return "method transfer";
    if (has && complementarity >= 0.5) return "shared problem, complementary evidence";
    if (has && distance >= 0.6) return "adjacent-domain bridge";
    return "source-backed topical overlap";
  }

  function validationFlags(shared, sharedSignal, methodAlignment, complementarity, knownConnection, conceptSignal = 0, conceptShared = []) {
    const specific = (conceptShared.length >= 1 && conceptSignal >= 0.05) || (shared.length >= 2 && sharedSignal >= 0.08);
    const flags = [];
    if (specific) flags.push("specific_shared_ground");
    if (methodAlignment >= 0.18) flags.push("method_alignment");
    if (complementarity >= 0.5) flags.push("complementary_evidence");
    if (knownConnection.length) flags.push("known_connection");
    if (!shared.length && !conceptShared.length) flags.push("no_exact_shared_phrase");
    if (!specific) flags.push("thin_shared_ground");
    if (sharedSignal < 0.05 && conceptSignal < 0.05) flags.push("low_specificity");
    return flags;
  }

  function confidenceBand(score, flags) {
    if (flags.includes("known_connection")) return "known connection";
    if (score >= 0.6 && flags.includes("specific_shared_ground") && flags.includes("method_alignment") && flags.includes("complementary_evidence")) return "strong signal";
    if (score >= 0.22 && flags.includes("specific_shared_ground")) return "promising signal";
    return "weak signal";
  }

  function normalizedWorkTitles(profile) {
    const titles = new Map();
    for (const part of sourceTextParts(profile)) {
      const title = normalize(part.work?.title || "");
      if (title.split(" ").length >= 4) titles.set(title, part.work.title);
    }
    return titles;
  }

  function sharedWorkTitles(a, b) {
    const aTitles = normalizedWorkTitles(a);
    const bTitles = normalizedWorkTitles(b);
    return [...aTitles.entries()]
      .filter(([title]) => bTitles.has(title))
      .map(([, original]) => original)
      .slice(0, 4);
  }

  function evidenceSnippet(profile, terms) {
    const normalizedTerms = terms.map((term) => normalize(term)).filter(Boolean);
    const evidenceTokens = uniq(normalizedTerms.flatMap((term) =>
      term.split(" ").filter((token) => token.length > 3 && !BROAD_TERMS.has(token) && !STOP_WORDS.has(token))
    ));
    const parts = sourceTextParts(profile);
    let best = null;
    for (const part of parts) {
      const text = normalize(part.text);
      const trust = part.trust == null ? 1 : part.trust;
      const phraseScore = normalizedTerms.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
      const tokenScore = evidenceTokens.reduce((sum, token) => sum + (text.includes(token) ? 0.25 : 0), 0);
      const score = (phraseScore + tokenScore) * trust + (part.kind === "work" ? 0.5 : 0);
      if (!best || score > best.score) best = { ...part, score };
    }
    if (best?.work?.title) {
      const year = best.work.year ? ` (${best.work.year})` : "";
      const detail = best.work.summary || best.work.abstract || (best.work.concepts || []).slice(0, 4).join(", ");
      return `${best.work.title}${year}${detail ? `. ${String(detail).slice(0, 180)}` : ""}`;
    }
    const sentences = String(best?.text || profile?.text || "")
      .replace(/\s+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((sentence) => sentence.length > 40);
    const sentence = sentences.find((item) => normalizedTerms.some((term) => normalize(item).includes(term))) ||
      sentences[0] ||
      `${profile?.name || "This profile"} contains related research language, but no clean source sentence was available.`;
    return sentence.slice(0, 260);
  }

  function explainMatch(model, activeIndex, profileIndex, score, shared, complementarity, methodAlignment, distance, knownConnection = [], conceptShared = []) {
    const active = model.profiles[activeIndex];
    const profile = model.profiles[profileIndex];
    const aSets = structuredSets(active);
    const bSets = structuredSets(profile);
    const fallbackShared = uniq([
      ...setIntersection(aSets.methods, bSets.methods),
      ...setIntersection(aSets.data, bSets.data),
      ...setIntersection(aSets.domains, bSets.domains),
    ]).slice(0, 4);
    // Lead with specific shared concepts (semantic), then distinctive lexical phrases.
    const lexicalLabels = shared.map((item) => item.term);
    const combined = uniq([...conceptShared, ...lexicalLabels]);
    const sharedLabels = (combined.length ? combined : fallbackShared).slice(0, 6);
    const hasShared = shared.length > 0 || conceptShared.length > 0;
    const stretch = uniq([
      ...setDifference(bSets.methods, aSets.methods),
      ...setDifference(bSets.data, aSets.data),
      ...setDifference(bSets.domains, aSets.domains),
    ]).slice(0, 5);
    const sharedConcept = sharedLabels[0] || "an adjacent research problem";
    const firstStretch = stretch[0] || "a complementary evidence base";
    const type = !hasShared ? "weak review signal" : knownConnection.length ? "known publication overlap with additional adjacent signals" : collaborationType(methodAlignment, complementarity, distance, hasShared);
    const evidenceTerms = sharedLabels.slice(0, 4);
    return {
      shared: sharedLabels,
      stretch,
      sharedConcept,
      evidenceA: evidenceSnippet(active, evidenceTerms),
      evidenceB: evidenceSnippet(profile, evidenceTerms),
      prompt: `Start with ${sharedConcept}: compare data, assumptions, and what ${firstStretch} would add to the analysis.`,
      text: `${profile.name} is a ${type} around ${sharedLabels.slice(0, 3).map(titleCase).join(", ") || titleCase(sharedConcept)}; the useful stretch is ${firstStretch}.`,
      scoreLabel: `${Math.round(score * 100)}%`,
      scorePct: Math.round(score * 100),
    };
  }

  function rankMatches(active, pool) {
    if (!active) return [];
    const candidates = (pool || []).filter((profile) => profile && profile.id !== active.id && profile.name !== active.name);
    const profiles = [active, ...candidates];
    const model = buildCorpusModel(profiles);
    const scored = candidates
      .map((_, index) => scorePair(model, 0, index + 1))
      .sort((a, b) => b.score - a.score);
    // Known collaborations are existing relationships, not NEW innovation leads —
    // demote them below every novel lead so the discovery feed surfaces new
    // connections first. They stay visible (labeled "known connection") at the end.
    const isKnown = (match) => match.validationFlags.includes("known_connection");
    const novel = scored.filter((match) => !isKnown(match));
    const known = scored.filter(isKnown);
    const sourceBacked = novel.filter((match) => match.score > 0.025 && (match.sharedTerms.length || match.conceptShared.length));
    const sourceBackedSet = new Set(sourceBacked.map((match) => match.profile.id));
    const reviewFallbacks = novel
      .filter((match) => !sourceBackedSet.has(match.profile.id))
      .slice(0, Math.max(0, 12 - sourceBacked.length))
      .map((match) => ({
        ...match,
        confidenceBand: "weak signal",
        validationFlags: uniq([...match.validationFlags, "review_candidate"]),
      }));
    const novelLeads = [...sourceBacked, ...reviewFallbacks]
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
    return [...novelLeads, ...known.slice(0, 6)];
  }

  function keywordCandidates(text, limit = 18, extraStops = []) {
    const counts = new Map();
    const stops = new Set(extraStops);
    for (const sentence of String(text || "").split(/[.!?;:\n]+/)) {
      const words = tokens(sentence, stops);
      for (const word of words) addCount(counts, word, 0.3);
      for (const [size, weight] of [[2, 1.2], [3, 1.6]]) {
        for (let index = 0; index <= words.length - size; index += 1) {
          addCount(counts, words.slice(index, index + size).join(" "), weight);
        }
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, limit)
      .map(([term]) => term);
  }

  window.ResearchMatcher = {
    buildCorpusModel,
    featureCounts,
    keywordCandidates,
    rankMatches,
    normalize,
  };
}());
