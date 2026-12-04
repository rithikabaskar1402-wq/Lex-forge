import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 mb-8 animate-fade-up">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-400 max-w-2xl leading-relaxed">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function Badge({ tone, children }: { tone: 'verified' | 'unverified' | 'critical' | 'high' | 'moderate' | 'direct' | 'apparent' | 'ambiguity' | 'demo' | 'neutral'; children: ReactNode }) {
  const tones: Record<string, string> = {
    verified: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
    unverified: 'bg-red-500/15 text-red-300 border border-red-500/30',
    critical: 'bg-red-500/15 text-red-300 border border-red-500/30',
    high: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    moderate: 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
    direct: 'bg-royal-500/20 text-royal-200 border border-royal-500/40',
    apparent: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
    ambiguity: 'bg-slate-500/15 text-slate-300 border border-slate-500/30',
    demo: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
    neutral: 'bg-white/5 text-slate-300 border border-white/10',
  };
  return <span className={`badge ${tones[tone]}`}>{children}</span>;
}

export function DisclaimerBanner() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[13px] leading-relaxed text-amber-200 animate-fade-up">
      <AlertTriangle size={18} className="mt-0.5 shrink-0" />
      <p>
        <strong>Disclaimer:</strong> All outputs are compliance-engineering drafts, not formal legal counsel.
        Every finding is grounded in verbatim text from the uploaded corpus; claims without supporting text are
        marked UNVERIFIED. Have a qualified lawyer review before any operational decision.
      </p>
    </div>
  );
}

export function VerificationIcon({ status }: { status: 'verified' | 'unverified' }) {
  return status === 'verified' ? (
    <span className="inline-flex items-center gap-1 text-emerald-300 text-xs font-semibold">
      <CheckCircle2 size={14} /> VERIFIED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-red-300 text-xs font-semibold">
      <ShieldAlert size={14} /> UNVERIFIED
    </span>
  );
}

export function EmptyState({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="card p-10 text-center animate-fade-up">
      <div className="mx-auto mb-4 w-12 h-12 rounded-xl bg-royal-500/15 text-royal-300 flex items-center justify-center">{icon}</div>
      <h3 className="text-white font-semibold">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto leading-relaxed">{body}</p>
    </div>
  );
}
