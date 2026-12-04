import { useEffect, useState } from 'react';
import { History, Loader2, Trash2 } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, VerificationIcon } from '../components/ui';
import type { AnalysisRow, AmendmentRow } from '../lib/db';
import { supabase } from '../lib/supabase';

export default function AnalysisHistory() {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [amendments, setAmendments] = useState<AmendmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = async () => {
    const [aRes, mRes] = await Promise.all([
      supabase.from('analyses').select('*').order('created_at', { ascending: false }),
      supabase.from('simulated_amendments').select('*').order('created_at', { ascending: false }),
    ]);
    setAnalyses((aRes.data as AnalysisRow[] | null) ?? []);
    setAmendments((mRes.data as AmendmentRow[] | null) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (id: string) => {
    await supabase.from('analyses').delete().eq('id', id);
    load();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analysis History" />
        <Card className="flex items-center justify-center py-14"><Loader2 size={22} className="animate-spin text-royal-300" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analysis History"
        subtitle="Every multi-agent run and simulated amendment, persisted with its full result so earlier versions of the compliance specification remain auditable."
      />

      {!analyses.length && !amendments.length ? (
        <EmptyState icon={<History size={22} />} title="Nothing recorded yet" body="Run your first regulatory analysis — it will be saved here with its complete conflict matrix, verification results, and architecture." />
      ) : (
        <div className="space-y-4">
          {analyses.map((a) => {
            const r = a.result;
            const open = expanded === a.id;
            return (
              <Card key={a.id} className="animate-fade-up">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <button className="text-left flex-1 min-w-0" onClick={() => setExpanded(open ? null : a.id)}>
                    <h3 className="font-semibold text-white">{a.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(a.created_at).toLocaleString()} · {r?.provisions.length ?? 0} provisions · {r?.conflicts.length ?? 0} conflicts
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {a.countries.map((c) => <Badge key={c} tone="neutral">{c}</Badge>)}
                      {a.industry && <Badge tone="neutral">{a.industry}</Badge>}
                    </div>
                  </button>
                  <button onClick={() => remove(a.id)} className="text-slate-500 hover:text-red-300" aria-label="Delete analysis"><Trash2 size={15} /></button>
                </div>

                {open && r && (
                  <div className="mt-4 space-y-3 border-t border-white/10 pt-4 animate-fade-up">
                    {r.verification.slice(0, 6).map((v, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-2 text-[12.5px]">
                        <VerificationIcon status={v.status} />
                        <span className="text-slate-300">{v.claim}</span>
                        <span className="text-slate-500 font-mono text-[11px]">{v.citationLabel}</span>
                      </div>
                    ))}
                    {!r.verification.length && <p className="text-sm text-slate-500">No verification records.</p>}
                  </div>
                )}
              </Card>
            );
          })}

          {amendments.map((m) => (
            <Card key={m.id} className="border-amber-500/25 animate-fade-up">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white">{m.title}</h3>
                    <Badge tone="demo">Hypothetical — not actual law</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Simulated {new Date(m.created_at).toLocaleString()} · {m.jurisdiction} · {m.result?.affectedProvisions.length ?? 0} affected provision(s)
                  </p>
                </div>
              </div>
              {m.result && (
                <ul className="mt-3 space-y-1 text-[13px] text-slate-300 list-disc ml-4">
                  {m.result.impactSummary.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
