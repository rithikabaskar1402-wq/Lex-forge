import type { LegalChunk } from './types';

const SECTION_RE =
  /(?:^|\n)\s*((?:Article|Section|Section|Art\.?|§)\s*\(?\d+[A-Za-z0-9.()\-–—]*\)?(?:\s*\(\d+\))?|\d+\.\d+(?:\.\d+)?\s+[A-Z][^\n]{0,90})/g;

export function splitIntoSections(content: string): { sectionLabel: string; text: string }[] {
  const normalized = content.replace(/\r\n/g, '\n');
  const marks: { index: number; label: string }[] = [];
  for (const m of normalized.matchAll(SECTION_RE)) {
    marks.push({ index: m.index + (m[0].startsWith('\n') ? 1 : 0), label: m[1].trim() });
  }
  if (marks.length === 0) {
    // No section markers found: keep the whole document as one chunk so
    // verbatim grounding still works.
    const chunks: { sectionLabel: string; text: string }[] = [];
    const size = 4000;
    for (let i = 0; i < normalized.length; i += size) {
      chunks.push({ sectionLabel: `(chunk ${Math.floor(i / size) + 1})`, text: normalized.slice(i, i + size) });
    }
    return chunks.length ? chunks : [{ sectionLabel: '(full text)', text: normalized }];
  }
  const chunks: { sectionLabel: string; text: string }[] = [];
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].index;
    const end = i + 1 < marks.length ? marks[i + 1].index : normalized.length;
    const text = normalized.slice(start, end).trim();
    if (text.length > 0) chunks.push({ sectionLabel: marks[i].label, text });
  }
  // Leading preamble before first section marker.
  if (marks[0].index > 120) {
    chunks.unshift({ sectionLabel: '(preamble)', text: normalized.slice(0, marks[0].index).trim() });
  }
  return chunks;
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'will', 'shall', 'must',
  'into', 'such', 'any', 'are', 'not', 'but', 'which', 'when', 'where', 'their',
  'have', 'been', 'than', 'then', 'them', 'they', 'were', 'would', 'could',
  'data', 'person', 'personal', 'including', 'include', 'may', 'also', 'each',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

const TOPIC_LEXICON: Record<string, string[]> = {
  transfer: ['transfer', 'transfers', 'cross-border', 'third-country', 'export', 'abroad', 'outside'],
  erasure: ['erasure', 'delete', 'deletion', 'erase', 'removed', 'removed'],
  breach: ['breach', 'notification', 'notify', 'incident'],
  consent: ['consent', 'agree', 'agreement', 'opt-in', 'opt-out'],
  localization: ['localization', 'stored', 'retain', 'retention', 'within', 'territory', 'local', 'reside'],
  encryption: ['encryption', 'encrypt', 'cryptographic', 'cipher', 'decryption', 'pseudonymize', 'anonymize'],
  access: ['access', 'access controls', 'authenticate', 'authentication', 'credential', 'role'],
  retention: ['retention', 'retain', 'retain', 'period', 'archive', 'purge'],
  audit: ['audit', 'log', 'logging', 'record', 'records', 'register', 'trace'],
  children: ['children', 'minor', 'minors', 'age', 'parental', 'guardian'],
  ai: ['automated', 'algorithmic', 'profiling', 'machine', 'ai', 'model'],
  marketing: ['marketing', 'advertise', 'advertising', 'promotional', 'solicit'],
  health: ['health', 'medical', 'biometric', 'genetic', 'clinical', 'patient'],
  dpo: ['officer', 'dpo', 'regulator', 'authority', 'supervisory', 'commissioner'],
  sensitive: ['sensitive', 'special', 'racial', 'ethnic', 'political', 'religious', 'sexual'],
  security: ['security', 'safeguards', 'protect', 'protection', 'secure', 'appropriate measures'],
};

export function topicsFor(text: string): string[] {
  const tokens = new Set(tokenize(text));
  const topics: string[] = [];
  for (const [topic, words] of Object.entries(TOPIC_LEXICON)) {
    if (words.some((w) => tokens.has(w))) topics.push(topic);
  }
  return topics;
}

export function scoreChunk(chunk: LegalChunk, queryTokens: Set<string>, queryTopics: string[]): number {
  const chunkTokens = tokenize(`${chunk.sectionLabel} ${chunk.text}`);
  if (chunkTokens.length === 0) return 0;
  const tokenSet = new Set(chunkTokens);
  let overlap = 0;
  for (const t of queryTokens) if (tokenSet.has(t)) overlap++;
  const topicBoost = topicsFor(chunk.text).filter((t) => queryTopics.includes(t)).length * 2;
  const keywordDensity = overlap / Math.max(1, Math.sqrt(chunkTokens.length));
  return overlap * 3 + topicBoost * 3 + keywordDensity * 6;
}

export function chunkDocument(
  documentId: string,
  documentTitle: string,
  jurisdiction: string,
  statuteName: string,
  content: string,
): LegalChunk[] {
  return splitIntoSections(content).map((s) => ({
    documentId,
    documentTitle,
    jurisdiction,
    statuteName,
    sectionLabel: s.sectionLabel,
    text: s.text,
  }));
}
