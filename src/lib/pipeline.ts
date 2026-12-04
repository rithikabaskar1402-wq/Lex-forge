import type {
  AmendmentResult,
  AnalysisInput,
  AnalysisResult,
  ConflictPair,
  Provision,
} from './types';
import {
  detectConflicts,
  extractObligations,
  generateArchitecture,
  retrieveProvisions,
  verifyCitations,
  buildWarnings,
} from './agents';
import { chunkDocument } from './retrieval';

export interface CorpusDoc {
  id: string;
  title: string;
  jurisdiction: string;
  statute_name: string;
  content: string;
}

export function runAnalysis(input: AnalysisInput, documents: CorpusDoc[]): AnalysisResult {
  const retrieval = retrieveProvisions(input, documents);
  const { obligations, trace: trace2 } = extractObligations(retrieval.provisions);
  const { conflicts, trace: trace3 } = detectConflicts(retrieval.provisions);
  const verification = verifyCitations(conflicts, retrieval.provisions);
  const { architecture, trace: trace4 } = generateArchitecture(input, retrieval.provisions, verification.conflicts);
  const warnings = buildWarnings(input, retrieval.provisions, verification.conflicts);

  return {
    provisions: retrieval.provisions,
    obligations,
    conflicts: verification.conflicts,
    verification: verification.records,
    architecture,
    warnings,
    agentTrace: [
      retrieval.trace,
      trace2,
      trace3,
      { agent: 'Citation Verification Agent', status: 'complete' as const, detail: verification.records[0]?.note ?? 'No claims to verify.' },
      trace4,
    ],
    corpusSize: retrieval.chunks.length,
    analyzedAt: new Date().toISOString(),
  };
}

export function simulateAmendment(
  input: AnalysisInput,
  documents: CorpusDoc[],
  baseResult: AnalysisResult,
  amendment: {
    title: string;
    jurisdiction: string;
    amendedText: string;
    targetDocumentId: string | null;
  },
): AmendmentResult {
  const targetDoc =
    amendment.targetDocumentId
      ? documents.find((d) => d.id === amendment.targetDocumentId)
      : documents.find((d) => d.jurisdiction === amendment.jurisdiction);

  const affectedProvisions: AmendmentResult['affectedProvisions'] = [];
  if (targetDoc) {
    const oldChunks = chunkDocument(
      targetDoc.id,
      targetDoc.title,
      targetDoc.jurisdiction,
      targetDoc.statute_name || targetDoc.title,
      targetDoc.content,
    );
    const amendmentTopics = new Set(
      amendment.amendedText.toLowerCase().match(/[a-z]+/g)?.filter((w) => w.length > 3) ?? [],
    );
    for (const chunk of oldChunks) {
      const chunkWords = chunk.text.toLowerCase().match(/[a-z]+/g) ?? [];
      const overlap = chunkWords.filter((w) => amendmentTopics.has(w)).length;
      if (overlap > 4 || chunk.sectionLabel === '(preamble)') {
        affectedProvisions.push({
          sectionLabel: chunk.sectionLabel,
          statuteName: targetDoc.statute_name || targetDoc.title,
          jurisdiction: targetDoc.jurisdiction,
          oldText: chunk.text.slice(0, 400),
          newText: amendment.amendedText.slice(0, 400),
        });
      }
    }
  }

  // Re-run the full pipeline with the amended text injected as a hypothetical source.
  const amendedCorpus: CorpusDoc[] = targetDoc
    ? documents.map((d) =>
        d.id === targetDoc.id
          ? { ...d, content: `${d.content}\n\n[SIMULATED AMENDMENT — HYPOTHETICAL, NOT ACTUAL LAW] ${amendment.title}\n${amendment.amendedText}` }
          : d,
      )
    : [
        ...documents,
        {
          id: `amendment-${Date.now()}`,
          title: `${amendment.title} (SIMULATED AMENDMENT)`,
          jurisdiction: amendment.jurisdiction,
          statute_name: amendment.title,
          content: `[SIMULATED AMENDMENT — HYPOTHETICAL, NOT ACTUAL LAW]\n${amendment.amendedText}`,
        },
      ];

  const reRun = runAnalysis(input, amendedCorpus);

  const oldKeys = new Set(baseResult.conflicts.map((c) => `${c.provisionA.id}|${c.provisionB.id}|${c.nature}`));
  const newConflicts = reRun.conflicts;
  const changed = newConflicts.filter(
    (c) => !oldKeys.has(`${c.provisionA.id}|${c.provisionB.id}|${c.nature}`),
  );

  const impactSummary: string[] = [];
  if (affectedProvisions.length === 0) {
    impactSummary.push(
      'The simulated amendment did not overlap any indexed provision in the corpus. No specification is affected; confirm the amendment targets a document that is actually uploaded.',
    );
  } else {
    impactSummary.push(
      `${affectedProvisions.length} indexed provision(s) in ${targetDoc?.jurisdiction ?? amendment.jurisdiction} overlap the simulated amendment text.`,
    );
  }
  if (changed.length > 0) {
    impactSummary.push(
      `${changed.length} new or materially changed conflict(s) after re-running conflict detection. The conflict matrix has been updated to the revised version.`,
    );
  } else {
    impactSummary.push('No new cross-jurisdiction conflicts emerged from the simulated amendment; the existing matrix stands.');
  }
  const unverified = reRun.verification.filter((v) => v.status === 'unverified').length;
  if (unverified > 0) {
    impactSummary.push(`${unverified} claim(s) in the revised analysis are UNVERIFIED against the corpus.`);
  }

  return {
    affectedProvisions,
    revisedConflicts: newConflicts,
    revisedArchitecture: reRun.architecture,
    impactSummary,
    warnings: [
      'The following analysis incorporates a SIMULATED amendment that is HYPOTHETICAL and NOT ACTUAL LAW. Do not treat any revised provision text as enacted legislation.',
      ...reRun.warnings,
    ],
    versionLabel: `v2 (amendment simulated ${new Date().toISOString().slice(0, 10)})`,
  };
}

export function markAmendedConflicts(base: ConflictPair[], amendmentResult: AmendmentResult): ConflictPair[] {
  const amendedIds = new Set(
    amendmentResult.revisedConflicts.map((c) => `${c.provisionA.id}|${c.provisionB.id}|${c.nature}`),
  );
  return base.map((c) =>
    amendedIds.has(`${c.provisionA.id}|${c.provisionB.id}|${c.nature}`)
      ? { ...c, resolution: `${c.resolution} [Re-evaluated under simulated amendment — ${amendmentResult.versionLabel}]` }
      : c,
  );
}

export type { Provision };
