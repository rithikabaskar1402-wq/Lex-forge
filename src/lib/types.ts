export interface LegalChunk {
  documentId: string;
  documentTitle: string;
  jurisdiction: string;
  statuteName: string;
  sectionLabel: string;
  text: string;
}

export interface Provision {
  id: string;
  jurisdiction: string;
  statuteName: string;
  sectionLabel: string;
  verbatimText: string;
  documentId: string;
  documentTitle: string;
  relevance: number;
}

export interface Obligation {
  provisionId: string;
  jurisdiction: string;
  kind: 'obligation' | 'restriction' | 'exception' | 'right';
  summary: string;
  verbatimText: string;
}

export interface ConflictPair {
  provisionA: Provision;
  provisionB: Provision;
  nature: string;
  explanation: string;
  severity: 'critical' | 'high' | 'moderate';
  resolution: string;
  conflictClass: 'direct' | 'apparent' | 'ambiguity';
  verification: VerificationStatus;
}

export type VerificationStatus = 'verified' | 'unverified';

export interface VerificationRecord {
  claimId: string;
  claim: string;
  status: VerificationStatus;
  citationLabel: string;
  matchedExcerpt: string;
  matchScore: number;
  note: string;
}

export interface ArchitecturePlan {
  systemArchitecture: string[];
  dataStrategy: string[];
  transferControls: string[];
  accessControls: string[];
  encryptionAudit: string[];
  retention: string[];
  implementationChecklist: { step: string; linkedProvision: string }[];
}

export interface AnalysisResult {
  provisions: Provision[];
  obligations: Obligation[];
  conflicts: ConflictPair[];
  verification: VerificationRecord[];
  architecture: ArchitecturePlan;
  warnings: string[];
  agentTrace: AgentTrace[];
  corpusSize: number;
  analyzedAt: string;
}

export interface AgentTrace {
  agent: string;
  status: 'complete';
  detail: string;
}

export interface AmendmentResult {
  affectedProvisions: { sectionLabel: string; statuteName: string; jurisdiction: string; oldText: string; newText: string }[];
  revisedConflicts: ConflictPair[];
  revisedArchitecture: ArchitecturePlan;
  impactSummary: string[];
  warnings: string[];
  versionLabel: string;
}

export interface AnalysisInput {
  title: string;
  productDescription: string;
  countries: string[];
  industry: string;
  dataTypes: string[];
  storageLocations: string[];
  crossBorderTransfers: string;
}
