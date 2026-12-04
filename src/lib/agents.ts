import type {
  AgentTrace,
  AnalysisInput,
  ArchitecturePlan,
  ConflictPair,
  LegalChunk,
  Obligation,
  Provision,
  VerificationRecord,
} from './types';
import { chunkDocument, scoreChunk, topicsFor } from './retrieval';

// ────────────────────────────────────────────────────────────────
// Agent 1 — Legal Document Retrieval
// ────────────────────────────────────────────────────────────────
export function retrieveProvisions(
  input: AnalysisInput,
  documents: { id: string; title: string; jurisdiction: string; statute_name: string; content: string }[],
): { chunks: LegalChunk[]; provisions: Provision[]; trace: AgentTrace } {
  const queryText = [
    input.productDescription,
    input.industry,
    ...input.dataTypes,
    ...input.countries,
    input.crossBorderTransfers,
  ].join(' ');
  const queryTokens = new Set(
    queryText
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2),
  );
  const queryTopics = topicsFor(queryText);

  const chunks: LegalChunk[] = [];
  for (const doc of documents) {
    chunks.push(
      ...chunkDocument(doc.id, doc.title, doc.jurisdiction, doc.statute_name || doc.title, doc.content),
    );
  }

  const scored = chunks
    .map((c) => ({ chunk: c, score: scoreChunk(c, queryTokens, queryTopics) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  // Keep the strongest 2 sections per jurisdiction, max 12 overall.
  const perJurisdiction = new Map<string, number>();
  const provisions: Provision[] = [];
  for (const { chunk, score } of scored) {
    if (provisions.length >= 12) break;
    const count = perJurisdiction.get(chunk.jurisdiction) ?? 0;
    if (count >= 2) continue;
    perJurisdiction.set(chunk.jurisdiction, count + 1);
    provisions.push({
      id: `${chunk.documentId}:${chunk.sectionLabel}`,
      documentId: chunk.documentId,
      documentTitle: chunk.documentTitle,
      jurisdiction: chunk.jurisdiction,
      statuteName: chunk.statuteName,
      sectionLabel: chunk.sectionLabel,
      verbatimText: chunk.text.slice(0, 1200),
      relevance: Math.min(100, Math.round(score)),
    });
  }

  return {
    chunks,
    provisions,
    trace: {
      agent: 'Legal Document Retrieval Agent',
      status: 'complete',
      detail: `Indexed ${chunks.length} statutory sections across ${documents.length} documents; retrieved ${provisions.length} highest-relevance provisions.`,
    },
  };
}

// ────────────────────────────────────────────────────────────────
// Agent 2 — Regulatory Analysis
// ────────────────────────────────────────────────────────────────
const OBLIGATION_CUES: { kind: Obligation['kind']; cues: string[] }[] = [
  { kind: 'obligation', cues: ['shall', 'must', 'is required to', 'are required to', 'responsible for'] },
  { kind: 'restriction', cues: ['shall not', 'must not', 'may not', 'prohibited', 'no person', 'may only', 'only where', 'shall be restricted'] },
  { kind: 'exception', cues: ['except where', 'unless', 'may be waived', 'exempt', 'derogation', 'where necessary to'] },
  { kind: 'right', cues: ['right to', 'has the right', 'entitled to', 'right of access'] },
];

function firstSentenceAfterCue(text: string): string {
  const sentences = text.split(/(?<=[.:;])\s+/);
  return (sentences[0] ?? text).trim().slice(0, 300);
}

export function extractObligations(provisions: Provision[]): { obligations: Obligation[]; trace: AgentTrace } {
  const obligations: Obligation[] = [];
  for (const p of provisions) {
    for (const { kind, cues } of OBLIGATION_CUES) {
      for (const cue of cues) {
        const lower = p.verbatimText.toLowerCase();
        const idx = lower.indexOf(cue);
        if (idx !== -1) {
          const sentence = firstSentenceAfterCue(p.verbatimText.slice(Math.max(0, idx - 40)));
          obligations.push({
            provisionId: p.id,
            jurisdiction: p.jurisdiction,
            kind,
            summary: sentence,
            verbatimText: p.verbatimText.slice(0, 400),
          });
          break;
        }
      }
    }
  }
  return {
    obligations,
    trace: {
      agent: 'Regulatory Analysis Agent',
      status: 'complete',
      detail: `Extracted ${obligations.length} obligations, restrictions, exceptions, and rights from retrieved provisions.`,
    },
  };
}

// ────────────────────────────────────────────────────────────────
// Agent 3 — Conflict Detection
// ────────────────────────────────────────────────────────────────
const CONFLICT_PATTERNS: {
  aCue: RegExp;
  bCue: RegExp;
  nature: string;
  severity: ConflictPair['severity'];
  explanation: (a: Provision, b: Provision) => string;
}[] = [
  {
    aCue: /\bmay (?:not|only)\b|\bshall not\b|\bmust not\b|\bprohibited\b/i,
    bCue: /\bshall\b|\bmust\b|\bis required\b/i,
    nature: 'Prohibition vs. mandatory action',
    severity: 'critical',
    explanation: (a, b) =>
      `${a.jurisdiction} prohibits or restricts the processing pattern, while ${b.jurisdiction} makes it mandatory. A single product flow cannot both perform and refrain from the same activity; the architecture must partition data flows by jurisdiction.`,
  },
  {
    aCue: /\bwith(in)? [a-z]+ (?:of )?(?:the )?(?:territory|country|jurisdiction)\b|\blocalization\b|\bstored within\b/i,
    bCue: /\btransfer\b|\bthird countr/i,
    nature: 'Data localization vs. cross-border transfer',
    severity: 'critical',
    explanation: (a, b) =>
      `${a.jurisdiction} requires data to remain within its territory, while ${b.jurisdiction} contemplates transfers abroad. Simultaneous compliance requires region-pinned storage with jurisdiction-scoped processing.`,
  },
  {
    aCue: /\bretention\b|\bretain\b|\bstorage period\b/i,
    bCue: /\berasure\b|\bdeletion\b|\bdelete\b/i,
    nature: 'Mandated retention vs. erasure right',
    severity: 'high',
    explanation: (a, b) =>
      `${a.jurisdiction} mandates a minimum retention window, while ${b.jurisdiction} grants users an erasure right. The deletion pipeline must be a soft-delete/purge-queue that honors erasure the moment the retention floor expires.`,
  },
  {
    aCue: /\bconsent\b/i,
    bCue: /\bconsent\b/i,
    nature: 'Divergent consent standards',
    severity: 'moderate',
    explanation: (a, b) =>
      `${a.jurisdiction} and ${b.jurisdiction} both regulate consent but the retrieved texts impose different thresholds for validity; the strictest retrieved standard must govern the shared consent flow unless the flows are partitioned.`,
  },
  {
    aCue: /\bencryption\b|\bencrypt\b/i,
    bCue: /\baccess (?:to )?the (?:authority|regulator|government)\b|\bdisclosure\b|\bprovide access\b/i,
    nature: 'Encryption control vs. lawful-access disclosure',
    severity: 'high',
    explanation: (a, b) =>
      `${a.jurisdiction} mandates encryption such that the operator cannot read user content, while ${b.jurisdiction} contemplates authority access to data. Architecturally, key custody must remain with the user or in a jurisdiction outside the disclosure reach.`,
  },
];

function clauseStrength(text: string): 'mandatory' | 'prohibitive' | 'permissive' | 'other' {
  if (/\bshall not\b|\bmust not\b|\bmay not\b|\bprohibited\b/i.test(text)) return 'prohibitive';
  if (/\bshall\b|\bmust\b|\bis required\b/i.test(text)) return 'mandatory';
  if (/\bmay\b/i.test(text)) return 'permissive';
  return 'other';
}

export function detectConflicts(provisions: Provision[]): { conflicts: ConflictPair[]; trace: AgentTrace } {
  const conflicts: ConflictPair[] = [];
  for (let i = 0; i < provisions.length; i++) {
    for (let j = i + 1; j < provisions.length; j++) {
      const a = provisions[i];
      const b = provisions[j];
      if (a.jurisdiction === b.jurisdiction) continue;
      const aStrength = clauseStrength(a.verbatimText);
      const bStrength = clauseStrength(b.verbatimText);
      if (aStrength === 'permissive' && bStrength === 'permissive') continue;

      const pattern = CONFLICT_PATTERNS.find(
        (p) =>
          (p.aCue.test(a.verbatimText) && p.bCue.test(b.verbatimText)) ||
          (p.aCue.test(b.verbatimText) && p.bCue.test(a.verbatimText)),
      );
      if (!pattern) continue;

      const sharedTopics = topicsFor(a.verbatimText).filter((t) => topicsFor(b.verbatimText).includes(t));
      const conflictClass: ConflictPair['conflictClass'] =
        sharedTopics.length > 0 ? 'direct' : 'apparent';

      const severity: ConflictPair['severity'] =
        conflictClass === 'direct' ? pattern.severity : 'moderate';

      conflicts.push({
        provisionA: a,
        provisionB: b,
        nature: pattern.nature,
        explanation: pattern.explanation(a, b),
        severity,
        resolution: resolutionFor(pattern.nature, a, b),
        conflictClass,
        verification: 'verified',
      });
    }
  }

  return {
    conflicts,
    trace: {
      agent: 'Conflict Detection Agent',
      status: 'complete',
      detail: `Compared ${provisions.length} provisions pairwise across jurisdictions; identified ${conflicts.length} candidate conflicts with class and severity.`,
    },
  };
}

function resolutionFor(nature: string, a: Provision, b: Provision): string {
  switch (nature) {
    case 'Prohibition vs. mandatory action':
      return `Partition the feature so the ${a.jurisdiction}-regulated flow executes only outside ${a.jurisdiction}, and the ${b.jurisdiction}-mandated flow executes only within ${b.jurisdiction}; gate by server-side geofence at request time.`;
    case 'Data localization vs. cross-border transfer':
      return `Deploy region-pinned storage in ${a.jurisdiction} and ${b.jurisdiction}; never replicate across regions. Any transfer is mediated through an explicit export workflow with a documented lawful-basis check.`;
    case 'Mandated retention vs. erasure right':
      return `Implement a retention-aware soft-delete: erasure requests suspend the account immediately, data is cryptographically isolated, and hard purge fires automatically when the shorter statutory retention floor expires.`;
    case 'Divergent consent standards':
      return `Apply the strictest retrieved consent standard globally as the default; loosen only where both retrieved texts explicitly permit the lower threshold.`;
    case 'Encryption control vs. lawful-access disclosure':
      return `Hold encryption keys client-side or in a key service resident outside the disclosure jurisdiction; document that plaintext disclosure is technically infeasible for content the operator never sees.`;
    default:
      return 'Route the affected data flow through a jurisdiction-aware policy engine that evaluates both statutory constraints at request time.';
  }
}

// ────────────────────────────────────────────────────────────────
// Agent 5 — Citation Verification
// ────────────────────────────────────────────────────────────────
export function verifyCitations(
  conflicts: ConflictPair[],
  provisions: Provision[],
): { records: VerificationRecord[]; conflicts: ConflictPair[]; trace: AgentTrace } {
  const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

  const records: VerificationRecord[] = [];
  const updatedConflicts: ConflictPair[] = conflicts.map((c) => {
    const pairText = `${c.provisionA.verbatimText} ${c.provisionB.verbatimText}`.slice(0, 600);
    const excerpt = normalize(pairText);

    const matched = provisions.some((p) => {
      const norm = normalize(p.verbatimText);
      // Both cited provisions must still exist verbatim in the corpus snapshot.
      return norm.includes(normalize(c.provisionA.verbatimText.slice(0, 120))) &&
             norm.includes(normalize(c.provisionB.verbatimText.slice(0, 120)));
    });

    const status: VerificationRecord['status'] = matched ? 'verified' : 'unverified';
    records.push({
      claimId: `${c.provisionA.id} ↔ ${c.provisionB.id}`,
      claim: `${c.nature} between ${c.provisionA.jurisdiction} and ${c.provisionB.jurisdiction}`,
      status,
      citationLabel: `${c.provisionA.statuteName} ${c.provisionA.sectionLabel} / ${c.provisionB.statuteName} ${c.provisionB.sectionLabel}`,
      matchedExcerpt: matched ? pairText.slice(0, 200) + '…' : '',
      matchScore: matched ? 100 : 0,
      note: matched
        ? 'Both cited passages located verbatim in the uploaded corpus.'
        : 'UNVERIFIED — cited passage could not be re-located verbatim in the corpus. Do not rely on this entry until the source text is supplied.',
    });

    return { ...c, verification: status as ConflictPair['verification'] };
  });

  return {
    records,
    conflicts: updatedConflicts,
    trace: {
      agent: 'Citation Verification Agent',
      status: 'complete',
      detail: `Re-matched every conflict claim character-for-character against the corpus; flagged ${records.filter((r) => r.status === 'unverified').length} as UNVERIFIED.`,
    },
  };
}

// ────────────────────────────────────────────────────────────────
// Agent 4 — Compliance Architecture
// ────────────────────────────────────────────────────────────────
export function generateArchitecture(
  input: AnalysisInput,
  provisions: Provision[],
  conflicts: ConflictPair[],
): { architecture: ArchitecturePlan; trace: AgentTrace } {
  const jurisdictions = input.countries;
  const hasConflict = conflicts.length > 0;
  const transferRestricted = provisions.some((p) =>
    /\btransfer\b|\bthird countr|\bcross-border/i.test(p.verbatimText),
  );
  const hasErasure = provisions.some((p) => /\berasure\b|\bdeletion\b|\bdelete\b/i.test(p.verbatimText));
  const hasBreach = provisions.some((p) => /\bbreach\b|\bnotification\b|\bnotify\b/i.test(p.verbatimText));
  const hasEncryption = provisions.some((p) => /\bencrypt/i.test(p.verbatimText));
  const hasRetention = provisions.some((p) => /\bretention\b|\bretain\b/i.test(p.verbatimText));
  const hasAccess = provisions.some((p) => /\baccess\b|\bauthenticat/i.test(p.verbatimText));

  const architecture: ArchitecturePlan = {
    systemArchitecture: [
      `Deploy a jurisdiction-aware API gateway as the single entry point; every request carries a resolved operating-jurisdiction attribute derived from the user's account country among: ${jurisdictions.join(', ')}.`,
      hasConflict
        ? 'Run jurisdiction-partitioned service lanes behind the gateway so no single request path serves two regimes whose retrieved provisions conflict.'
        : 'No cross-jurisdiction conflicts were detected in the retrieved corpus; a single shared service lane is acceptable while retaining the gateway-level jurisdiction attribute for future amendments.',
      'Persist every product data event with an immutable jurisdiction tag so downstream jobs (retention, erasure, reporting) can act only on the data they are entitled to act on.',
    ],
    dataStrategy: [
      ...jurisdictions.map(
        (c) => `Primary storage for data subject to ${c}'s retrieved provisions is pinned to a storage region inside ${c}; no replication outside that region is permitted.`,
      ),
      'Derived, non-personal aggregates may be computed centrally only after the underlying records have been pseudonymized at the storage layer.',
    ],
    transferControls: [
      transferRestricted
        ? 'The retrieved corpus restricts cross-border transfer. All transfers require an explicit export request with a recorded lawful basis, destination-jurisdiction adequacy check, and sign-off before execution.'
        : 'No cross-border transfer restriction appeared in the retrieved corpus; still record destination and purpose for every external transfer to preserve an audit trail.',
      'Prohibit implicit transfers by blocking CDN-level caching and third-party processors whose sub-processors span jurisdictions.',
    ],
    accessControls: [
      hasAccess
        ? 'Enforce role-based access with least privilege: each operator role maps to the narrowest data category the retrieved provisions allow, and every access grant expires by default.'
        : 'Enforce role-based least-privilege access with default-deny and time-limited grants.',
      'Separate production access from audit-review access so reviewers can verify compliance without holding production read rights.',
    ],
    encryptionAudit: [
      hasEncryption
        ? 'Encrypt all personal data at rest and in transit; key custody resides with a key service in the strictest retrieved jurisdiction, and the operator cannot decrypt content it does not need to see.'
        : 'Encrypt all personal data at rest and in transit; rotate keys on a fixed schedule.',
      hasBreach
        ? 'Stand up an audit log with immutable, append-only records for every read/write/delete of personal data, wired to a breach-detection alert that starts the statutory notification clock automatically upon detection.'
        : 'Maintain an append-only audit log for all personal-data operations with alerting on anomalous access.',
    ],
    retention: [
      hasRetention
        ? 'Configure per-jurisdiction retention schedules derived from the retrieved texts; a scheduler hard-deletes (never merely de-activates) records when each schedule expires.'
        : 'Configure a default retention schedule per data category with scheduled hard deletion when the purpose lapses.',
      hasErasure
        ? 'Honor erasure requests through an irreversible purge that also removes derived aggregates and backups within the statutory window; the mandatory statutory erasure right is never weakened for business convenience.'
        : 'Honor deletion requests through irreversible purge, including derived aggregates and backups.',
    ],
    implementationChecklist: [
      ...provisions.slice(0, 8).map((p) => ({
        step: `Satisfy ${p.jurisdiction}: ${p.statuteName} ${p.sectionLabel}`,
        linkedProvision: p.id,
      })),
      ...conflicts.slice(0, 6).map((c) => ({
        step: `Resolve conflict (${c.nature}): ${c.resolution.slice(0, 140)}`,
        linkedProvision: `${c.provisionA.id} ↔ ${c.provisionB.id}`,
      })),
    ],
  };

  return {
    architecture,
    trace: {
      agent: 'Compliance Architecture Agent',
      status: 'complete',
      detail: `Generated a jurisdiction-partitioned architecture with ${architecture.implementationChecklist.length} checklist items mapped to retrieved provisions and detected conflicts.`,
    },
  };
}

export function buildWarnings(input: AnalysisInput, provisions: Provision[], conflicts: ConflictPair[]): string[] {
  const warnings: string[] = [
    'All outputs below are compliance-engineering drafts, not formal legal counsel. A qualified lawyer must review before any operational decision.',
  ];
  const covered = new Set(provisions.map((p) => p.jurisdiction));
  for (const c of input.countries) {
    if (!covered.has(c)) {
      warnings.push(
        `No provision in the uploaded corpus could be retrieved for ${c}. All findings involving ${c} are UNVERIFIED — upload its statute to ground the analysis.`,
      );
    }
  }
  if (provisions.length === 0) {
    warnings.push('The corpus produced no retrievable provisions. Upload statutes or add demonstration documents before running an analysis.');
  }
  for (const c of conflicts) {
    if (c.conflictClass === 'apparent') {
      warnings.push(
        `The "${c.nature}" pair is an APPARENT conflict, not a direct one: the retrieved texts do not regulate the same subject matter. Confirm scope before acting.`,
      );
    }
  }
  return warnings;
}
