import { useState } from 'react';
import {
  LayoutDashboard, FilePlus2, Library, Grid3X3, ShieldCheck, GitBranch, History, Scale, Menu, X,
} from 'lucide-react';
import Dashboard from './pages/Dashboard';
import NewAnalysis from './pages/NewAnalysis';
import DocumentLibrary from './pages/DocumentLibrary';
import ConflictMatrixPage from './pages/ConflictMatrixPage';
import ComplianceReports from './pages/ComplianceReports';
import AmendmentSimulator from './pages/AmendmentSimulator';
import AnalysisHistory from './pages/AnalysisHistory';
import { useCorpus } from './lib/db';

export type ViewKey =
  | 'dashboard'
  | 'new-analysis'
  | 'library'
  | 'conflict-matrix'
  | 'reports'
  | 'amendment-simulator'
  | 'history';

const NAV: { key: ViewKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'new-analysis', label: 'New Regulatory Analysis', icon: FilePlus2 },
  { key: 'library', label: 'Legal Document Library', icon: Library },
  { key: 'conflict-matrix', label: 'Conflict Matrix', icon: Grid3X3 },
  { key: 'reports', label: 'Compliance Reports', icon: ShieldCheck },
  { key: 'amendment-simulator', label: 'Amendment Simulator', icon: GitBranch },
  { key: 'history', label: 'Analysis History', icon: History },
];

export default function App() {
  const [view, setView] = useState<ViewKey>('dashboard');
  const [navOpen, setNavOpen] = useState(false);
  const corpus = useCorpus();

  const navigate = (v: ViewKey) => {
    setView(v);
    setNavOpen(false);
  };

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => navigate(key)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition text-left ${
            view === key
              ? 'bg-royal-600/25 text-white border border-royal-500/40'
              : 'text-slate-400 hover:text-slate-100 hover:bg-white/5 border border-transparent'
          }`}
        >
          <Icon size={17} className={view === key ? 'text-royal-300' : ''} />
          <span className="lg:inline">{label}</span>
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-navy-950">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-white/10 bg-navy-900/50 p-5">
        <Logo />
        <div className="mt-8 flex-1">{nav}</div>
        <p className="text-[11px] text-slate-500 leading-relaxed border-t border-white/10 pt-4">
          Compliance-engineering drafts only. Not legal counsel. Demonstration statutes are clearly labeled.
        </p>
      </aside>

      {/* Sidebar — mobile */}
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setNavOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 bg-navy-900 p-5 border-r border-white/10 overflow-y-auto">
            <div className="flex items-center justify-between">
              <Logo />
              <button onClick={() => setNavOpen(false)} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            <div className="mt-8">{nav}</div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden flex items-center justify-between border-b border-white/10 px-4 py-3 bg-navy-900/60 sticky top-0 z-30">
          <Logo compact />
          <button onClick={() => setNavOpen(true)} className="text-slate-300 hover:text-white">
            <Menu size={22} />
          </button>
        </header>

        <main className="flex-1 p-5 md:p-8 max-w-7xl w-full mx-auto">
          {view === 'dashboard' && <Dashboard corpus={corpus} onNavigate={navigate} />}
          {view === 'new-analysis' && <NewAnalysis corpus={corpus} onNavigate={navigate} />}
          {view === 'library' && <DocumentLibrary corpus={corpus} />}
          {view === 'conflict-matrix' && <ConflictMatrixPage corpus={corpus} />}
          {view === 'reports' && <ComplianceReports />}
          {view === 'amendment-simulator' && <AmendmentSimulator />}
          {view === 'history' && <AnalysisHistory />}
        </main>
      </div>
    </div>
  );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="w-9 h-9 rounded-lg bg-gradient-to-br from-royal-500 to-royal-700 flex items-center justify-center shadow-glow">
        <Scale size={18} className="text-white" />
      </span>
      <div>
        <p className="font-bold text-white leading-tight tracking-tight">LexForge</p>
        {!compact && (
          <p className="text-[10.5px] text-slate-400 leading-tight">Regulatory Conflict Resolver</p>
        )}
      </div>
    </div>
  );
}
