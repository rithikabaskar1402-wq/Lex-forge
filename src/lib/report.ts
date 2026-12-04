import type { AnalysisInput, AnalysisResult, AmendmentResult } from './types';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const VERIFICATION_BADGE: Record<string, string> = {
  verified: '<span style="color:#047857;font-weight:700">VERIFIED</span>',
  unverified: '<span style="color:#b91c1c;font-weight:700">UNVERIFIED</span>',
};

export function buildReportHtml(
  input: AnalysisInput,
  result: AnalysisResult,
  amendment?: AmendmentResult | null,
): string {
  const date = new Date().toLocaleString();
  const conflictRows = result.conflicts
    .map(
      (c, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${esc(c.provisionA.jurisdiction)}<br><small>${esc(c.provisionA.statuteName)} — ${esc(c.provisionA.sectionLabel)}</small></td>
      <td><blockquote>${esc(c.provisionA.verbatimText.slice(0, 300))}…</blockquote></td>
      <td>${esc(c.provisionB.jurisdiction)}<br><small>${esc(c.provisionB.statuteName)} — ${esc(c.provisionB.sectionLabel)}</small></td>
      <td><blockquote>${esc(c.provisionB.verbatimText.slice(0, 300))}…</blockquote></td>
      <td>${esc(c.nature)}<br><small>Class: ${c.conflictClass} · Severity: ${c.severity}</small></td>
      <td>${esc(c.explanation)}</td>
      <td>${esc(c.resolution)}</td>
      <td>${VERIFICATION_BADGE[c.verification] ?? 'UNVERIFIED'}</td>
    </tr>`,
    )
    .join('\n');

  const provisionRows = result.provisions
    .map(
      (p) => `
    <tr>
      <td>${esc(p.jurisdiction)}</td>
      <td>${esc(p.statuteName)} — ${esc(p.sectionLabel)}</td>
      <td><blockquote>${esc(p.verbatimText.slice(0, 240))}…</blockquote></td>
      <td>${p.relevance}</td>
    </tr>`,
    )
    .join('\n');

  const verificationRows = result.verification
    .map(
      (v) => `
    <tr>
      <td>${esc(v.claim)}</td>
      <td>${esc(v.citationLabel)}</td>
      <td>${VERIFICATION_BADGE[v.status] ?? esc(v.status)}</td>
      <td>${esc(v.note)}</td>
    </tr>`,
    )
    .join('\n');

  const checklistRows = result.architecture.implementationChecklist
    .map(
      (s) => `
    <tr>
      <td>${esc(s.step)}</td>
      <td><code>${esc(s.linkedProvision)}</code></td>
    </tr>`,
    )
    .join('\n');

  const list = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

  const amendmentSection = amendment
    ? `
  <h2>9. Regulatory Amendment Impact Analysis</h2>
  <p class="disclaimer"><strong>SIMULATED AMENDMENT — HYPOTHETICAL, NOT ACTUAL LAW.</strong> The following section incorporates a hypothetical amendment generated for scenario testing. It is not enacted legislation.</p>
  <h3>Affected statutory provisions</h3>
  <ul>${amendment.affectedProvisions
    .map((a) => `<li><strong>${esc(a.jurisdiction)} — ${esc(a.statuteName)} ${esc(a.sectionLabel)}</strong><br><em>Previous:</em> ${esc(a.oldText)}…<br><em>Amended:</em> ${esc(a.newText)}…</li>`)
    .join('') || '<li>No indexed provision overlapped the amendment text.</li>'}</ul>
  <h3>Impact summary</h3>
  ${list(amendment.impactSummary)}
  <h3>Revised conflict matrix</h3>
  <p>${amendment.revisedConflicts.length} conflict(s) detected after re-running the pipeline with the simulated amendment injected. ${amendment.revisedConflicts.length - result.conflicts.length >= 0 ? 'Net change: +' : 'Net change: '}${amendment.revisedConflicts.length - result.conflicts.length}.</p>
  <p><strong>Specification version:</strong> ${esc(amendment.versionLabel)}</p>`
    : `<h2>9. Regulatory Amendment Impact Analysis</h2><p>No simulated amendment has been applied to this analysis. Use the Regulatory Amendment Simulator to inject a hypothetical amendment and re-evaluate the affected provisions.</p>`;

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>LexForge Compliance Report — ${esc(input.title)}</title>
<style>
  body { font-family: Georgia, 'Times New Roman', serif; color: #1a2740; margin: 40px auto; max-width: 1100px; line-height: 1.55; }
  h1 { border-bottom: 3px solid #4a2a99; padding-bottom: 8px; }
  h2 { color: #3d267c; margin-top: 34px; border-bottom: 1px solid #c8d4ea; padding-bottom: 4px; }
  h3 { color: #2f4370; }
  table { border-collapse: collapse; width: 100%; margin: 14px 0; font-size: 12.5px; }
  th, td { border: 1px solid #c8d4ea; padding: 7px 9px; text-align: left; vertical-align: top; }
  th { background: #e6ebf5; font-family: Helvetica, Arial, sans-serif; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
  blockquote { margin: 0; font-style: italic; color: #37415a; }
  small { color: #5a6785; }
  code { background: #f4f6fb; padding: 1px 4px; font-size: 11.5px; }
  .disclaimer { background: #fdf6ec; border: 1px solid #f0d9a8; padding: 10px 14px; border-radius: 6px; font-size: 13px; }
  .meta { color: #5a6785; font-size: 13px; }
  @media print { body { margin: 12mm; } }
</style>
</head>
<body>
  <h1>LexForge — Compliance Engineering Report</h1>
  <p class="meta">Analysis: <strong>${esc(input.title)}</strong> · Generated ${esc(date)}</p>
  <p class="disclaimer"><strong>Disclaimer:</strong> This report is a compliance-engineering draft generated from the user-supplied legal corpus. It is <strong>not formal legal counsel</strong>. Every legal finding below is grounded in verbatim excerpts of the uploaded documents; where evidence was missing, the finding is marked UNVERIFIED. Do not rely on this report for operational decisions without review by a qualified lawyer in each jurisdiction.</p>

  <h2>1. Executive Summary</h2>
  <p>Feature under analysis: ${esc(input.productDescription) || '(not described)'}</p>
  <p>Industry: ${esc(input.industry) || '(unspecified)'} · Jurisdictions analyzed: ${esc(input.countries.join(', ') || '(none specified)')}</p>
  <ul>
    <li>${result.provisions.length} statutory provisions retrieved from a corpus of ${result.corpusSize} indexed sections.</li>
    <li>${result.obligations.length} obligations, restrictions, exceptions, and mandatory rights extracted.</li>
    <li>${result.conflicts.length} cross-jurisdiction conflict(s) detected (${result.conflicts.filter((c) => c.conflictClass === 'direct').length} direct, ${result.conflicts.filter((c) => c.conflictClass === 'apparent').length} apparent).</li>
    <li>Citation verification: ${result.verification.filter((v) => v.status === 'verified').length} verified, ${result.verification.filter((v) => v.status === 'unverified').length} unverified.</li>
  </ul>

  <h2>2. Analyzed Jurisdictions</h2>
  ${list(input.countries.length ? input.countries : ['(none specified)'])}
  ${result.warnings.length ? `<h3>Flags and warnings</h3>${list(result.warnings)}` : ''}

  <h2>3. Retrieved Statutory Provisions</h2>
  <table>
    <thead><tr><th>Jurisdiction</th><th>Statute — Section</th><th>Verbatim text (excerpt)</th><th>Relevance</th></tr></thead>
    <tbody>${provisionRows || '<tr><td colspan="4">No provisions retrieved. Upload statutes or add demonstration documents.</td></tr>'}</tbody>
  </table>

  <h2>4. Legal Conflict Matrix</h2>
  <table>
    <thead><tr><th>#</th><th>Jurisdiction A</th><th>Verbatim requirement (A)</th><th>Jurisdiction B</th><th>Verbatim requirement (B)</th><th>Nature of conflict</th><th>Explanation of incompatibility</th><th>Proposed resolution</th><th>Citation status</th></tr></thead>
    <tbody>${conflictRows || '<tr><td colspan="9">No cross-jurisdiction conflicts detected in the retrieved corpus.</td></tr>'}</tbody>
  </table>

  <h2>5. Citation Verification Results</h2>
  <table>
    <thead><tr><th>Claim</th><th>Citation</th><th>Status</th><th>Note</th></tr></thead>
    <tbody>${verificationRows || '<tr><td colspan="4">No claims to verify.</td></tr>'}</tbody>
  </table>

  <h2>6. Proposed Compliant Technical Architecture</h2>
  <h3>System architecture</h3>${list(result.architecture.systemArchitecture)}
  <h3>Data storage and processing strategy</h3>${list(result.architecture.dataStrategy)}
  <h3>Cross-border data transfer controls</h3>${list(result.architecture.transferControls)}
  <h3>Access control mechanisms</h3>${list(result.architecture.accessControls)}
  <h3>Encryption and audit logging requirements</h3>${list(result.architecture.encryptionAudit)}
  <h3>Data retention and deletion policies</h3>${list(result.architecture.retention)}

  <h2>7. Policy Specifications</h2>
  <p>The architecture above constitutes the technical policy specification. Each measure is traceable to the retrieved statutory excerpts in Sections 3 and 4; no requirement has been weakened for business convenience, and mandatory statutory rights (erasure, breach notification deadlines) are preserved in full.</p>

  <h2>8. Mandatory Rights Protection Checklist</h2>
  <table>
    <thead><tr><th>Compliance implementation step</th><th>Linked provision</th></tr></thead>
    <tbody>${checklistRows || '<tr><td colspan="2">No checklist items.</td></tr>'}</tbody>
  </table>

  ${amendmentSection}

  <p class="meta" style="margin-top:40px;border-top:1px solid #c8d4ea;padding-top:10px">Generated by LexForge — Cross-Jurisdictional Regulatory Conflict Resolver. Compliance-engineering draft, not legal counsel.</p>
</body>
</html>`;
}

export function downloadReport(
  input: AnalysisInput,
  result: AnalysisResult,
  amendment?: AmendmentResult | null,
) {
  const html = buildReportHtml(input, result, amendment);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lexforge-report-${input.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'analysis'}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
