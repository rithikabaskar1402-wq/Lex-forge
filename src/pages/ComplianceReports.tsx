import { useEffect, useState } from 'react';
import { ShieldCheck, Download, Loader2 } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState, DisclaimerBanner } from '../components/ui';
import type { AnalysisRow } from '../lib/db';
import { supabase } from '../lib/supabase';
import { downloadReport } from '../lib/report';
import type { AnalysisInput } from '../lib/types';

export default function ComplianceReports() {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AnalysisRow | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('analyses').select('*').order('created_at', { ascending: false });
      setAnalyses(data ?? []);
      setSelected((s) => s ?? (data as AnalysisRow[] | null)?.[0] ?? null);
      setLoading(false);
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Compliance Reports" />
        <Card className="flex items-center justify-center py-14"><Loader2 size={22} className="animate-spin text-royal-300" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Reports"
        subtitle="Nine-section compliance-engineering reports generated from saved analyses, with verbatim citations and mandatory-rights protections baked in."
      />
      <DisclaimerBanner />

      {!analyses.length ? (
        <EmptyState icon={<ShieldCheck size={22} />} title="No reports yet" body="Run a regulatory analysis first. Every completed analysis is saved and converted into a downloadable compliance report here." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {analyses.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelected(a)}
                className={`w-full text-left card p-4 transition ${selected?.id === a.id ? 'border-royal-400/60 bg-royal-600/10' : 'hover:border-white/25'}`}
              >
                <p className="font-semibold text-white text-sm">{a.title}</p>
                <p className="text-xs text-slate-400 mt-1">{new Date(a.created_at).toLocaleString()}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {a.countries.slice(0, 3).map((c) => <Badge key={c} tone="neutral">{c}</Badge>)}
                  {a.countries.length > 3 && <Badge tone="neutral">+{a.countries.length - 3}</Badge>}
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-2 space-y-5 animate-fade-up">
              <Card>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-white text-lg">{selected.title}</h2>
                    <p className="text-sm text-slate-400 mt-1">{selected.product_description}</p>
                  </div>
                  <button
                    className="btn-primary"
                    onClick={() =>
                      selected.result &&
                      downloadReport(
                        {
                          title: selected.title,
                          productDescription: selected.product_description,
                          countries: selected.countries,
                          industry: selected.industry,
                          dataTypes: selected.data_types,
                          storageLocations: selected.storage_locations,
                          crossBorderTransfers: selected.cross_border_transfers,
                        } as AnalysisInput,
                        selected.result,
                      )
                    }
                  >
                    <Download size={15} /> Download report
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Provisions', value: selected.result?.provisions.length ?? 0 },
                    { label: 'Conflicts', value: selected.result?.conflicts.length ?? 0 },
                    { label: 'Verified', value: selected.result?.verification.filter((v) => v.status === 'verified').length ?? 0 },
                    { label: 'Unverified', value: selected.result?.verification.filter((v) => v.status === 'unverified').length ?? 0 },
                  ].map((s) => (
                    <div key={s.label} className="rounded-lg bg-navy-950/60 border border-white/10 p-3">
                      <p className="text-2xl font-bold text-white">{s.value}</p>
                      <p className="text-[11px] text-slate-400 uppercase tracking-wide mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>
              </Card>

              {selected.result && (
                <>
                  <Card>
                    <h3 className="font-semibold text-white mb-3">Architecture summary</h3>
                    <div className="space-y-4 text-[13px]">
                      {[
                        { title: 'System architecture', items: selected.result.architecture.systemArchitecture },
                        { title: 'Transfer controls', items: selected.result.architecture.transferControls },
                        { title: 'Encryption & audit logging', items: selected.result.architecture.encryptionAudit },
                        { title: 'Retention & deletion', items: selected.result.architecture.retention },
                      ].map((group) => (
                        <div key={group.title}>
                          <p className="text-xs font-semibold uppercase tracking-wider text-royal-300 mb-1.5">{group.title}</p>
                          <ul className="list-disc ml-4 space-y-1 text-slate-300 leading-relaxed">
                            {group.items.slice(0, 3).map((item, i) => <li key={i}>{item}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card>
                    <h3 className="font-semibold text-white mb-3">Mandatory rights protection checklist</h3>
                    <ul className="space-y-2 text-[13px]">
                      {selected.result.architecture.implementationChecklist.map((item, i) => (
                        <li key={i} className="flex gap-2.5 items-start">
                          <span className="mt-1 w-3.5 h-3.5 rounded border border-emerald-400/60 bg-emerald-500/20 shrink-0" />
                          <div>
                            <p className="text-slate-200">{item.step}</p>
                            <p className="text-[11px] text-slate-500 font-mono">{item.linkedProvision}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
