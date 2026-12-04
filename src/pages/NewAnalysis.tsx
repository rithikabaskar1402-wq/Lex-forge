import { useMemo, useState } from 'react';
import { Loader2, Play, CheckCircle2, Download, X } from 'lucide-react';
import { PageHeader, Card, Badge, DisclaimerBanner, VerificationIcon } from '../components/ui';
import type { useCorpus } from '../lib/db';
import { supabase } from '../lib/supabase';
import { runAnalysis, type CorpusDoc } from '../lib/pipeline';
import { downloadReport } from '../lib/report';
import type { AnalysisInput, AnalysisResult } from '../lib/types';
import type { ViewKey } from '../App';

const COUNTRY_SUGGESTIONS = [
  'Republic of Avernia',
  'Federal Union of Borlandia',
  'Kingdom of Caledon',
  'United States',
  'European Union',
  'United Kingdom',
  'Singapore',
  'Brazil',
];

const STEP_LABELS = [
  'Retrieving statutory provisions from corpus…',
  'Extracting obligations, restrictions, and rights…',
  'Comparing provisions across jurisdictions…',
  'Verifying citations against verbatim text…',
  'Generating compliant architecture…',
];

export default function NewAnalysis({ corpus, onNavigate }: { corpus: ReturnType<typeof useCorpus>; onNavigate: (v: ViewKey) => void }) {
  const [form, setForm] = useState<AnalysisInput>({
    title: '',
    productDescription: '',
    countries: [],
    industry: '',
    dataTypes: [],
    storageLocations: [] as string[],
    crossBorderTransfers: '',
  });
  const [storageList, setStorageList] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const docsAsCorpus: CorpusDoc[] = useMemo(
    () => corpus.documents.map((d) => ({ id: d.id, title: d.title, jurisdiction: d.jurisdiction, statute_name: d.statute_name, content: d.content })),
    [corpus.documents],
  );

  const toggle = (field: 'countries' | 'dataTypes', value: string) => {
    setForm((f) => {
      const list = f[field];
      return { ...f, [field]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
  };

  const run = async () => {
    if (!form.productDescription.trim() || form.countries.length === 0) {
      setError('Enter a product description and select at least one operating jurisdiction.');
      return;
    }
    setError(null);
    setRunning(true);
    setResult(null);
    setSavedId(null);

    const input: AnalysisInput = {
      ...form,
      title: form.title.trim() || `Analysis — ${new Date().toLocaleDateString()}`,
      storageLocations: storageList,
    };

    // Run the pipeline step-by-step so the user sees agent progress.
    let final: AnalysisResult | null = null;
    for (let i = 0; i < STEP_LABELS.length; i++) {
      setStep(i);
      await new Promise((r) => setTimeout(r, 350));
      if (i === STEP_LABELS.length - 1) {
        final = runAnalysis(input, docsAsCorpus);
      }
    }
    if (!final) {
      setError('The analysis pipeline did not produce a result. Check that documents are loaded in the library.');
      setRunning(false);
      return;
    }
    setResult(final);

    const { data, error: insertErr } = await supabase
      .from('analyses')
      .insert({
        title: input.title,
        product_description: input.productDescription,
        countries: input.countries,
        industry: input.industry,
        data_types: input.dataTypes,
        storage_locations: input.storageLocations,
        cross_border_transfers: input.crossBorderTransfers,
        result: final,
      })
      .select('id')
      .maybeSingle();
    if (insertErr) setError(`Analysis completed but could not be saved to history: ${insertErr.message}`);
    else if (data) setSavedId(data.id);
    setRunning(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="New Regulatory Analysis"
        subtitle="Describe your product and operating jurisdictions. The six-agent pipeline grounds every finding in verbatim corpus text."
      />
      <DisclaimerBanner />

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <Card className="xl:col-span-2">
          <h2 className="font-semibold text-white mb-4">Product & scope</h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Analysis title</label>
              <input className="input-field mt-1.5" placeholder="e.g. Cross-border health data feature" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Product or feature description *</label>
              <textarea className="input-field mt-1.5 min-h-[90px]" placeholder="Describe the feature: what it does, whose data it processes, and how it reaches users." value={form.productDescription} onChange={(e) => setForm({ ...form, productDescription: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Operating countries / jurisdictions *</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {COUNTRY_SUGGESTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggle('countries', c)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                      form.countries.includes(c)
                        ? 'bg-royal-600/30 border-royal-400/60 text-royal-100'
                        : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <input
                className="input-field mt-2"
                placeholder="Add another jurisdiction and press Enter"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                    toggle('countries', e.currentTarget.value.trim());
                    e.currentTarget.value = '';
                  }
                }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Industry sector</label>
              <input className="input-field mt-1.5" placeholder="e.g. Health technology, fintech, e-commerce" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Types of data processed</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {['Personal identifiers', 'Health / biometric', 'Financial', 'Children’s data', 'Location', 'Behavioral / profiling'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggle('dataTypes', t)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                      form.dataTypes.includes(t)
                        ? 'bg-royal-600/30 border-royal-400/60 text-royal-100'
                        : 'border-white/10 text-slate-400 hover:border-white/25 hover:text-slate-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Data storage locations</label>
              <input
                className="input-field mt-1.5"
                placeholder="Type a region and press Enter"
                onKeyDown={(e) => {
                  const v = e.currentTarget.value.trim();
                  if (e.key === 'Enter' && v) {
                    setStorageList((s) => [...s, v]);
                    e.currentTarget.value = '';
                  }
                }}
              />
              {storageList.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {storageList.map((s, i) => (
                    <span key={`${s}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-xs text-slate-300">
                      {s}
                      <button onClick={() => setStorageList((l) => l.filter((_, j) => j !== i))} className="text-slate-500 hover:text-red-300"><X size={12} /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Cross-border transfer requirements</label>
              <textarea className="input-field mt-1.5 min-h-[70px]" placeholder="e.g. Analytics processing in a third country; centralized support access from any region…" value={form.crossBorderTransfers} onChange={(e) => setForm({ ...form, crossBorderTransfers: e.target.value })} />
            </div>

            <div className="rounded-lg border border-white/10 bg-navy-950/50 p-3 text-[12px] text-slate-400 leading-relaxed">
              Corpus in scope: <strong className="text-slate-200">{corpus.documents.length}</strong> document(s) across{' '}
              <strong className="text-slate-200">{new Set(corpus.documents.map((d) => d.jurisdiction)).size}</strong> jurisdiction(s).
              {!corpus.documents.length && ' Upload statutes in the Document Library first.'}
            </div>

            {error && <p className="text-sm text-red-300">{error}</p>}

            <button className="btn-primary w-full" onClick={run} disabled={running || corpus.loading}>
              {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
              {running ? 'Running multi-agent pipeline…' : 'Run multi-agent analysis'}
            </button>
          </div>
        </Card>

        <div className="xl:col-span-3 space-y-6">
          {running && (
            <Card>
              <h2 className="font-semibold text-white mb-4">Pipeline progress</h2>
              <ol className="space-y-3">
                {STEP_LABELS.map((label, i) => (
                  <li key={label} className="flex items-center gap-3 text-sm">
                    {i < step ? (
                      <CheckCircle2 size={16} className="text-emerald-400" />
                    ) : i === step ? (
                      <Loader2 size={16} className="text-royal-300 animate-spin" />
                    ) : (
                      <span className="w-4 h-4 rounded-full border border-white/20" />
                    )}
                    <span className={i <= step ? 'text-slate-200' : 'text-slate-500'}>{label}</span>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {result && (
            <div className="space-y-6 animate-fade-up">
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-semibold text-white">Analysis result</h2>
                  <div className="flex gap-2">
                    {savedId && <Badge tone="neutral">Saved to history</Badge>}
                    <button className="btn-primary !py-2" onClick={() => downloadReport(form as AnalysisInput, result)}>
                      <Download size={15} /> Download report
                    </button>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Provisions retrieved', value: result.provisions.length },
                    { label: 'Obligations extracted', value: result.obligations.length },
                    { label: 'Conflicts detected', value: result.conflicts.length },
                    { label: 'Unverified claims', value: result.verification.filter((v) => v.status === 'unverified').length },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg bg-navy-950/60 border border-white/10 p-3">
                      <p className="text-2xl font-bold text-white">{s.value}</p>
                      <p className="text-[11px] text-slate-400 uppercase tracking-wide mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {result.warnings.length > 0 && (
                <Card className="border-amber-500/30">
                  <h3 className="text-sm font-semibold text-amber-200 mb-2">Evidence flags</h3>
                  <ul className="space-y-1.5 text-[13px] text-amber-100/90 list-disc ml-4">
                    {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
                  </ul>
                </Card>
              )}

              <Card>
                <h3 className="font-semibold text-white mb-3">Retrieved provisions (verbatim)</h3>
                <div className="space-y-3">
                  {result.provisions.map((p) => (
                    <div key={p.id} className="rounded-lg border border-white/10 bg-navy-950/50 p-3">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <Badge tone="neutral">{p.jurisdiction}</Badge>
                        <span className="text-xs text-slate-400">{p.statuteName} — <span className="text-slate-200">{p.sectionLabel}</span></span>
                        <span className="ml-auto text-[11px] text-slate-500">relevance {p.relevance}</span>
                      </div>
                      <blockquote className="text-[13px] text-slate-300 leading-relaxed border-l-2 border-royal-500/50 pl-3 font-serif">
                        “{p.verbatimText.slice(0, 320)}{p.verbatimText.length > 320 ? '…' : ''}”
                      </blockquote>
                    </div>
                  ))}
                  {!result.provisions.length && <p className="text-sm text-slate-400">No provisions retrieved — upload statutes covering these jurisdictions.</p>}
                </div>
              </Card>

              {result.conflicts.length > 0 && (
                <Card>
                  <h3 className="font-semibold text-white mb-3">Detected conflicts</h3>
                  <div className="space-y-3">
                    {result.conflicts.map((c, i) => (
                      <div key={i} className="rounded-lg border border-white/10 bg-navy-950/50 p-4">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <Badge tone={c.severity}>{c.severity}</Badge>
                          <Badge tone={c.conflictClass}>{c.conflictClass}</Badge>
                          <VerificationIcon status={c.verification} />
                          <span className="text-xs text-slate-400">{c.nature}</span>
                        </div>
                        <p className="text-[13px] text-slate-300 leading-relaxed">{c.explanation}</p>
                        <p className="mt-2 text-[13px] text-emerald-200/90 leading-relaxed"><strong>Resolution:</strong> {c.resolution}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <Card>
                <h3 className="font-semibold text-white mb-3">Agent trace</h3>
                <ol className="space-y-2 text-[13px]">
                  {result.agentTrace.map((t, i) => (
                    <li key={i} className="flex gap-3">
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-slate-200 font-medium">{t.agent}</p>
                        <p className="text-slate-400 leading-relaxed">{t.detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Card>

              <button className="btn-ghost w-full" onClick={() => onNavigate('amendment-simulator')}>
                Next: simulate a regulatory amendment on this analysis
              </button>
            </div>
          )}

          {!running && !result && (
            <Card className="flex flex-col items-center justify-center py-14 text-center">
              <Play size={28} className="text-royal-400 mb-3" />
              <h3 className="font-semibold text-white">No analysis yet</h3>
              <p className="mt-1.5 text-sm text-slate-400 max-w-sm leading-relaxed">
                Fill in the product scope and run the pipeline. Results appear here with verbatim citations and verification status.
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
