import {
  Grid3X3, Library, GitBranch, FilePlus2, AlertTriangle, ArrowRight,
} from 'lucide-react';
import { PageHeader, Card, DisclaimerBanner } from '../components/ui';
import type { useCorpus } from '../lib/db';
import type { ViewKey } from '../App';

const AGENTS = [
  { name: 'Legal Document Retrieval', detail: 'Indexes the corpus into statutory sections and retrieves the highest-relevance provisions.' },
  { name: 'Regulatory Analysis', detail: 'Extracts obligations, restrictions, exceptions, and mandatory rights from retrieved text.' },
  { name: 'Conflict Detection', detail: 'Compares provisions pairwise across jurisdictions and classifies direct vs. apparent conflicts.' },
  { name: 'Compliance Architecture', detail: 'Generates jurisdiction-partitioned system designs and implementation checklists.' },
  { name: 'Citation Verification', detail: 'Re-matches every claim character-for-character against the corpus; flags UNVERIFIED claims.' },
  { name: 'Amendment Monitoring', detail: 'Re-evaluates affected specifications when simulated amendments are injected.' },
];

export default function Dashboard({ corpus, onNavigate }: { corpus: ReturnType<typeof useCorpus>; onNavigate: (v: ViewKey) => void }) {
  const stats = [
    { label: 'Corpus documents', value: corpus.documents.length, icon: Library, view: 'library' as ViewKey },
    { label: 'Jurisdictions covered', value: new Set(corpus.documents.map((d) => d.jurisdiction)).size, icon: Grid3X3, view: 'library' as ViewKey },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard"
        subtitle="Cross-jurisdictional regulatory conflict resolution, grounded strictly in the text of your uploaded legal corpus."
      />
      <DisclaimerBanner />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-up">
        <button onClick={() => onNavigate('new-analysis')} className="card p-5 text-left hover:border-royal-500/50 transition group">
          <FilePlus2 size={22} className="text-royal-300" />
          <h3 className="mt-3 font-semibold text-white">New Regulatory Analysis</h3>
          <p className="mt-1 text-sm text-slate-400">Run the six-agent pipeline against your product spec.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-royal-300 group-hover:gap-2 transition-all">
            Start analysis <ArrowRight size={13} />
          </span>
        </button>
        <button onClick={() => onNavigate('library')} className="card p-5 text-left hover:border-royal-500/50 transition group">
          <Library size={22} className="text-royal-300" />
          <h3 className="mt-3 font-semibold text-white">Legal Document Library</h3>
          <p className="mt-1 text-sm text-slate-400">{corpus.documents.length} document(s) indexed across {new Set(corpus.documents.map((d) => d.jurisdiction)).size} jurisdiction(s).</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-royal-300 group-hover:gap-2 transition-all">
            Manage corpus <ArrowRight size={13} />
          </span>
        </button>
        <button onClick={() => onNavigate('amendment-simulator')} className="card p-5 text-left hover:border-royal-500/50 transition group">
          <GitBranch size={22} className="text-royal-300" />
          <h3 className="mt-3 font-semibold text-white">Amendment Simulator</h3>
          <p className="mt-1 text-sm text-slate-400">Inject a hypothetical amendment and re-evaluate affected provisions.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-royal-300 group-hover:gap-2 transition-all">
            Simulate <ArrowRight size={13} />
          </span>
        </button>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Multi-agent pipeline</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {AGENTS.map((a, i) => (
            <Card key={a.name} className="animate-fade-up">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-md bg-royal-500/20 text-royal-200 text-xs font-bold flex items-center justify-center">{i + 1}</span>
                <h3 className="font-semibold text-white text-sm">{a.name}</h3>
              </div>
              <p className="mt-2.5 text-[13px] text-slate-400 leading-relaxed">{a.detail}</p>
            </Card>
          ))}
        </div>
      </div>

      <Card className="border-amber-500/20">
        <div className="flex items-start gap-3">
          <AlertTriangle size={18} className="text-amber-300 shrink-0 mt-0.5" />
          <div className="text-[13px] text-slate-300 leading-relaxed">
            <p className="font-semibold text-amber-200">Anti-fabrication guarantees</p>
            <ul className="list-disc ml-4 mt-1.5 space-y-1">
              <li>Every obligation cited in a report is quoted verbatim from your corpus — never generated.</li>
              <li>Claims that cannot be re-matched against the corpus are marked UNVERIFIED, never silently kept.</li>
              <li>Missing evidence is flagged, not filled in. Simulated amendments are always labeled hypothetical.</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
