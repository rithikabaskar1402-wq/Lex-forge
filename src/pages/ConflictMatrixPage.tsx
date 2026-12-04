import { useEffect, useState } from 'react';
import { Grid3X3, Loader2 } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, VerificationIcon, DisclaimerBanner } from '../components/ui';
import type { useCorpus, AnalysisRow } from '../lib/db';
import { supabase } from '../lib/supabase';
import type { ConflictPair } from '../lib/types';

const SEV_ORDER: Record<ConflictPair['severity'], number> = { critical: 0, high: 1, moderate: 2 };

export default function ConflictMatrixPage({ corpus }: { corpus: ReturnType<typeof useCorpus> }) {
  const { analyses } = useLatestAnalysis();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const analysis: AnalysisRow | undefined = selectedId
    ? analyses.find((a) => a.id === selectedId)
    : analyses[0];

  if (corpus.loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Conflict Matrix" />
        <Card className="flex items-center justify-center py-14"><Loader2 size={22} className="animate-spin text-royal-300" /></Card>
      </div>
    );
  }

  const conflicts = analysis?.result?.conflicts ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conflict Matrix"
        subtitle="Formal cross-jurisdiction incompatibilities: verbatim requirements from each statute side-by-side, with severity, class, and citation verification status."
      />
      <DisclaimerBanner />

      {analyses.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {analyses.slice(0, 8).map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedId(a.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
                analysis?.id === a.id ? 'bg-royal-600/30 border-royal-400/60 text-royal-100' : 'border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              {a.title}
            </button>
          ))}
        </div>
      )}

      {!analysis || conflicts.length === 0 ? (
        <EmptyState
          icon={<Grid3X3 size={22} />}
          title="No conflicts to display"
          body="Run a regulatory analysis first. Conflicts appear here once the Conflict Detection Agent compares provisions across at least two jurisdictions."
        />
      ) : (
        <Card className="!p-0 overflow-hidden animate-fade-up">
          <div className="overflow-x-auto">
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="bg-navy-950/80 text-left">
                  {['Jurisdiction A', 'Verbatim requirement (A)', 'Jurisdiction B', 'Verbatim requirement (B)', 'Nature of conflict', 'Explanation', 'Severity', 'Proposed resolution', 'Citation status'].map((h) => (
                    <th key={h} className="px-3 py-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 border-b border-white/10 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...conflicts]
                  .sort((a, b) => SEV_ORDER[a.severity] - SEV_ORDER[b.severity])
                  .map((c, i) => (
                    <tr key={i} className="border-b border-white/5 align-top hover:bg-white/[0.02]">
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-100">{c.provisionA.jurisdiction}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{c.provisionA.statuteName} — {c.provisionA.sectionLabel}</p>
                      </td>
                      <td className="px-3 py-3 max-w-[240px]"><blockquote className="font-serif italic text-slate-300 leading-relaxed">“{c.provisionA.verbatimText.slice(0, 220)}…”</blockquote></td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-100">{c.provisionB.jurisdiction}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{c.provisionB.statuteName} — {c.provisionB.sectionLabel}</p>
                      </td>
                      <td className="px-3 py-3 max-w-[240px]"><blockquote className="font-serif italic text-slate-300 leading-relaxed">“{c.provisionB.verbatimText.slice(0, 220)}…”</blockquote></td>
                      <td className="px-3 py-3 text-slate-300">{c.nature}</td>
                      <td className="px-3 py-3 text-slate-400 leading-relaxed">{c.explanation}</td>
                      <td className="px-3 py-3"><div className="flex flex-col gap-1.5"><Badge tone={c.severity}>{c.severity}</Badge><Badge tone={c.conflictClass}>{c.conflictClass}</Badge></div></td>
                      <td className="px-3 py-3 text-emerald-200/85 leading-relaxed">{c.resolution}</td>
                      <td className="px-3 py-3"><VerificationIcon status={c.verification} /></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function useLatestAnalysis() {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const { data } = await supabase.from('analyses').select('*').order('created_at', { ascending: false });
      if (!cancelled) setAnalyses(data ?? []);
    };
    load();
    const t = setInterval(load, 15000);
    return () => { cancelled = true; clearInterval(t); };
  }, []);
  return { analyses };
}


