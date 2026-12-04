import { useEffect, useState } from 'react';
import { GitBranch, Loader2, Download, FlaskConical } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, DisclaimerBanner } from '../components/ui';
import type { AnalysisRow } from '../lib/db';
import { supabase } from '../lib/supabase';
import { simulateAmendment, type CorpusDoc } from '../lib/pipeline';
import { downloadReport } from '../lib/report';
import type { AmendmentResult, AnalysisInput } from '../lib/types';

export default function AmendmentSimulator() {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: '', jurisdiction: '', amendedText: '' });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<AmendmentResult | null>(null);
  const [baseInput, setBaseInput] = useState<AnalysisInput | null>(null);
  const [corpusDocs, setCorpusDocs] = useState<CorpusDoc[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [analysesRes, docsRes] = await Promise.all([
        supabase.from('analyses').select('*').order('created_at', { ascending: false }),
        supabase.from('legal_documents').select('*').order('created_at', { ascending: false }),
      ]);
      const a = (analysesRes.data as AnalysisRow[] | null) ?? [];
      setAnalyses(a);
      setSelectedId((s) => s ?? a[0]?.id ?? null);
      setCorpusDocs(
        ((docsRes.data as { id: string; title: string; jurisdiction: string; statute_name: string; content: string }[] | null) ?? []).map((d) => ({
          id: d.id, title: d.title, jurisdiction: d.jurisdiction, statute_name: d.statute_name, content: d.content,
        })),
      );
      setLoading(false);
    })();
  }, []);

  const selected = analyses.find((a) => a.id === selectedId) ?? null;

  const run = async () => {
    if (!selected?.result) {
      setError('Select an analysis that has a completed result.');
      return;
    }
    if (!form.title.trim() || !form.amendedText.trim()) {
      setError('Give the simulated amendment a title and its amended statutory text.');
      return;
    }
    setError(null);
    setRunning(true);
    await new Promise((r) => setTimeout(r, 400));

    const input: AnalysisInput = {
      title: selected.title,
      productDescription: selected.product_description,
      countries: selected.countries,
      industry: selected.industry,
      dataTypes: selected.data_types,
      storageLocations: selected.storage_locations,
      crossBorderTransfers: selected.cross_border_transfers,
    };
    setBaseInput(input);

    const amendmentResult = simulateAmendment(input, corpusDocs, selected.result, {
      title: form.title.trim(),
      jurisdiction: form.jurisdiction.trim() || selected.countries[0] || 'Unspecified',
      amendedText: form.amendedText,
      targetDocumentId: null,
    });
    setResult(amendmentResult);

    await supabase.from('simulated_amendments').insert({
      title: form.title.trim(),
      jurisdiction: form.jurisdiction.trim() || selected.countries[0] || 'Unspecified',
      amended_text: form.amendedText,
      analysis_id: selected.id,
      result: amendmentResult,
    });
    setRunning(false);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Regulatory Amendment Simulator" />
        <Card className="flex items-center justify-center py-14"><Loader2 size={22} className="animate-spin text-royal-300" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Regulatory Amendment Simulator"
        subtitle="Inject a hypothetical amendment into the legal corpus. The Amendment Monitoring Agent identifies affected provisions, re-runs conflict detection, and issues a revised specification."
      />
      <DisclaimerBanner />

      {!analyses.length ? (
        <EmptyState icon={<GitBranch size={22} />} title="No analyses to amend" body="Run a regulatory analysis first — the simulator re-evaluates a saved analysis under a hypothetical change in the law." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
          <Card className="xl:col-span-2">
            <h2 className="font-semibold text-white mb-4">Simulated amendment</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Base analysis</label>
                <select className="input-field mt-1.5" value={selectedId ?? ''} onChange={(e) => setSelectedId(e.target.value)}>
                  {analyses.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Amendment title</label>
                <input className="input-field mt-1.5" placeholder="e.g. Hypothetical Amendment to Avernia Art. 3" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Jurisdiction</label>
                <input className="input-field mt-1.5" placeholder="e.g. Republic of Avernia" value={form.jurisdiction} onChange={(e) => setForm({ ...form, jurisdiction: e.target.value })} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Amended statutory text (hypothetical)</label>
                <textarea className="input-field mt-1.5 min-h-[140px] font-mono text-[12.5px]" placeholder="Draft the amended provision text exactly as it would read. For example: 'Article 3 — Cross-Border Transfer Restriction. The transfer of personal data to any third country is prohibited…'" value={form.amendedText} onChange={(e) => setForm({ ...form, amendedText: e.target.value })} />
              </div>
              {error && <p className="text-sm text-red-300">{error}</p>}
              <button className="btn-primary w-full" onClick={run} disabled={running}>
                {running ? <Loader2 size={16} className="animate-spin" /> : <FlaskConical size={16} />}
                {running ? 'Re-evaluating compliance specification…' : 'Inject amendment & re-evaluate'}
              </button>
              <p className="text-[12px] text-slate-500 leading-relaxed border border-amber-500/25 bg-amber-500/10 rounded-lg p-3 text-amber-200">
                Simulated amendments are clearly labeled as <strong>hypothetical, not actual law</strong> — in every result view and in the downloaded report. They never overwrite the original corpus document.
              </p>
            </div>
          </Card>

          <div className="xl:col-span-3 space-y-5">
            {result ? (
              <div className="space-y-5 animate-fade-up">
                <Card className="border-amber-500/30">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Badge tone="demo">Simulated — hypothetical, not actual law</Badge>
                    <span className="text-xs text-slate-400">{result.versionLabel}</span>
                  </div>
                  <h2 className="mt-3 font-semibold text-white">Amendment impact analysis</h2>
                  <ul className="mt-2 space-y-1.5 text-[13px] text-amber-100/90 list-disc ml-4">
                    {result.impactSummary.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                  <button
                    className="btn-primary mt-4"
                    onClick={() => baseInput && downloadReport(baseInput, analyses.find((a) => a.id === selectedId)!.result!, result)}
                  >
                    <Download size={15} /> Download revised report
                  </button>
                </Card>

                <Card>
                  <h3 className="font-semibold text-white mb-3">Affected statutory provisions</h3>
                  {result.affectedProvisions.length === 0 ? (
                    <p className="text-sm text-slate-400">No indexed provision overlapped the amendment text.</p>
                  ) : (
                    <div className="space-y-3">
                      {result.affectedProvisions.map((a, i) => (
                        <div key={i} className="rounded-lg border border-white/10 bg-navy-950/50 p-3">
                          <p className="text-xs font-semibold text-royal-200 mb-1.5">{a.jurisdiction} — {a.statuteName} {a.sectionLabel}</p>
                          <p className="text-[12.5px] text-slate-400 font-serif leading-relaxed"><span className="text-[10px] uppercase tracking-wider text-slate-500 not-italic font-sans">Previous: </span>{a.oldText}…</p>
                          <p className="mt-1.5 text-[12.5px] text-amber-100 font-serif leading-relaxed"><span className="text-[10px] uppercase tracking-wider text-amber-400 not-italic font-sans">Amended: </span>{a.newText}…</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                {result.revisedConflicts.length > 0 && (
                  <Card>
                    <h3 className="font-semibold text-white mb-3">Revised conflict matrix ({result.revisedConflicts.length})</h3>
                    <div className="space-y-3">
                      {result.revisedConflicts.map((c, i) => (
                        <div key={i} className="rounded-lg border border-white/10 bg-navy-950/50 p-4">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge tone={c.severity}>{c.severity}</Badge>
                            <Badge tone={c.conflictClass}>{c.conflictClass}</Badge>
                            <span className="text-xs text-slate-400">{c.nature}</span>
                          </div>
                          <p className="text-[13px] text-slate-300 leading-relaxed">{c.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                <Card>
                  <h3 className="font-semibold text-white mb-2">Version history note</h3>
                  <p className="text-[13px] text-slate-400 leading-relaxed">
                    This simulation is saved to history as <span className="font-mono text-slate-300">{result.versionLabel}</span>. The original corpus
                    document was never modified; the amended text existed only inside the simulation snapshot and the revised report.
                  </p>
                </Card>
              </div>
            ) : (
              <EmptyState
                icon={<GitBranch size={22} />}
                title="No simulation run yet"
                body="Choose a base analysis, draft a hypothetical amendment, and inject it. The pipeline re-runs and shows exactly which provisions, conflicts, and architecture items change."
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
