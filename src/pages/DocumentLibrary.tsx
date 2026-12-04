import { useRef, useState } from 'react';
import { Upload, FileText, Trash2, Loader2, FlaskConical, Search } from 'lucide-react';
import { PageHeader, Card, Badge, EmptyState } from '../components/ui';
import type { useCorpus } from '../lib/db';
import { supabase } from '../lib/supabase';
import { chunkDocument } from '../lib/retrieval';
import type { LegalChunk } from '../lib/types';

export default function DocumentLibrary({ corpus }: { corpus: ReturnType<typeof useCorpus> }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [meta, setMeta] = useState({ title: '', jurisdiction: '', statuteName: '' });
  const [pasteText, setPasteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<{ doc: ReturnType<() => ReturnType<typeof useCorpus>['documents'][number]>; chunks: LegalChunk[] } | null>(null);

  const uploadText = async (content: string, fileType: string, sourceTitle: string) => {
    const { error: insertErr } = await supabase.from('legal_documents').insert({
      title: meta.title.trim() || sourceTitle,
      jurisdiction: meta.jurisdiction.trim() || 'Unspecified',
      statute_name: meta.statuteName.trim() || meta.title.trim() || sourceTitle,
      content,
      file_type: fileType,
      is_demonstration: false,
    });
    if (insertErr) {
      setErr(`Upload failed: ${insertErr.message}`);
      return false;
    }
    await corpus.refresh();
    return true;
  };

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    let ok = 0;
    for (const file of Array.from(files)) {
      const isPdf = file.name.toLowerCase().endsWith('.pdf');
      const isText = /\.(txt|md|text)$/i.test(file.name);
      if (!isPdf && !isText) {
        setErr(`${file.name}: unsupported type. Upload PDF, TXT, or MD files.`);
        continue;
      }
      let content: string;
      if (isPdf) {
        // Minimal PDF text extraction: pull readable text runs from raw PDF streams.
        const raw = await file.text();
        const runs = raw.match(/\(([^()\\]|\\[()\\])*\)/g) ?? [];
        content = runs
          .map((r) => r.slice(1, -1).replace(/\\([()\\])/g, '$1'))
          .filter((s) => /[a-zA-Z]{4,}/.test(s) && !/^\/[A-Za-z]+$/.test(s.trim()))
          .join(' ')
          .trim();
        if (content.length < 200) {
          setErr(`${file.name}: could not extract readable text. The PDF may be scanned or use compressed text streams — paste the statute text instead.`);
          continue;
        }
      } else {
        content = await file.text();
      }
      if (await uploadText(content, isPdf ? 'pdf' : 'txt', file.name.replace(/\.[^.]+$/, ''))) ok++;
    }
    if (ok > 0) setMsg(`${ok} document(s) uploaded and indexed into the corpus.`);
    setBusy(false);
    if (fileInput.current) fileInput.current.value = '';
  };

  const addPasted = async () => {
    if (!pasteText.trim()) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    if (await uploadText(pasteText, 'txt', 'Pasted statute')) {
      setMsg('Statute text added to the corpus and indexed.');
      setPasteText('');
      setMeta({ title: '', jurisdiction: '', statuteName: '' });
    }
    setBusy(false);
  };

  const remove = async (id: string) => {
    const { error: delErr } = await supabase.from('legal_documents').delete().eq('id', id);
    if (delErr) setErr(`Delete failed: ${delErr.message}`);
    else await corpus.refresh();
  };

  const openPreview = (doc: ReturnType<typeof useCorpus>['documents'][number]) => {
    const chunks = chunkDocument(doc.id, doc.title, doc.jurisdiction, doc.statute_name || doc.title, doc.content);
    setPreview({ doc, chunks });
  };

  const filtered = corpus.documents.filter(
    (d) =>
      !query.trim() ||
      `${d.title} ${d.jurisdiction} ${d.statute_name}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Legal Document Library"
        subtitle="Upload the statutes, regulations, and ordinances that ground every analysis. Retrieval, conflict detection, and citation verification operate only on this corpus."
      />

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <Card className="xl:col-span-2">
          <h2 className="font-semibold text-white mb-4">Add to corpus</h2>

          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3">
              <input className="input-field" placeholder="Document title" value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <input className="input-field" placeholder="Jurisdiction" value={meta.jurisdiction} onChange={(e) => setMeta({ ...meta, jurisdiction: e.target.value })} />
                <input className="input-field" placeholder="Statute name" value={meta.statuteName} onChange={(e) => setMeta({ ...meta, statuteName: e.target.value })} />
              </div>
            </div>

            <label
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/15 hover:border-royal-400/50 hover:bg-white/[0.03] transition p-8 cursor-pointer text-center"
            >
              <input
                ref={fileInput}
                type="file"
                multiple
                accept=".pdf,.txt,.md"
                className="hidden"
                onChange={(e) => onFiles(e.target.files)}
              />
              {busy ? <Loader2 size={24} className="text-royal-300 animate-spin" /> : <Upload size={24} className="text-royal-300" />}
              <span className="text-sm font-medium text-slate-200">Upload statutory PDFs or text files</span>
              <span className="text-xs text-slate-500">PDF, TXT, MD — multiple files supported</span>
            </label>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-white/10" /></div>
              <div className="relative flex justify-center"><span className="bg-navy-900 px-3 text-[11px] uppercase tracking-wider text-slate-500">or paste text</span></div>
            </div>

            <textarea className="input-field min-h-[110px] font-mono text-[12.5px]" placeholder="Paste the verbatim statute text. Use section headings like 'Article 4 …' or 'Section 3.1 …' so the retrieval agent can index sections precisely." value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
            <button className="btn-primary w-full" onClick={addPasted} disabled={busy || !pasteText.trim()}>
              Add statute text
            </button>

            {msg && <p className="text-sm text-emerald-300">{msg}</p>}
            {err && <p className="text-sm text-red-300">{err}</p>}
            {corpus.error && <p className="text-sm text-red-300">Corpus error: {corpus.error}</p>}
          </div>
        </Card>

        <div className="xl:col-span-3 space-y-4">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input-field pl-9" placeholder="Search the corpus by title, jurisdiction, or statute…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>

          {corpus.loading ? (
            <Card className="flex items-center justify-center py-14"><Loader2 size={22} className="animate-spin text-royal-300" /></Card>
          ) : filtered.length === 0 ? (
            <EmptyState icon={<FileText size={22} />} title="Corpus is empty" body="Upload a statute PDF, add a text file, or paste statutory text. Demonstration statutes can be restored by reloading the app after clearing the library." />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((d) => (
                <Card key={d.id} className="flex flex-col animate-fade-up">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white text-sm leading-snug break-words">{d.title}</h3>
                      <p className="mt-1 text-xs text-slate-400">{d.jurisdiction} · {d.file_type.toUpperCase()}</p>
                    </div>
                    {d.is_demonstration && <Badge tone="demo">Demo data</Badge>}
                  </div>
                  <p className="mt-3 text-[12.5px] text-slate-400 leading-relaxed border-l-2 border-white/10 pl-3 font-serif line-clamp-3">
                    {d.content.slice(0, 220)}…
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button className="btn-ghost !py-1.5 !px-3 !text-xs flex-1" onClick={() => openPreview(d)}>Inspect sections</button>
                    <button className="btn-ghost !py-1.5 !px-3 !text-xs text-red-300 hover:bg-red-500/10" onClick={() => remove(d.id)} aria-label="Delete document">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="absolute inset-0 bg-black/70" />
          <div className="card relative max-w-3xl w-full max-h-[80vh] overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h3 className="font-semibold text-white">{preview.doc.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{preview.chunks.length} indexed statutory section(s)</p>
              </div>
              <div className="flex items-center gap-2">
                {preview.doc.is_demonstration && <Badge tone="demo">Demo data</Badge>}
                <button onClick={() => setPreview(null)} className="btn-ghost !py-1.5 !px-2.5 !text-xs">Close</button>
              </div>
            </div>
            <div className="space-y-3">
              {preview.chunks.map((c, i) => (
                <div key={i} className="rounded-lg border border-white/10 bg-navy-950/50 p-3">
                  <p className="text-xs font-semibold text-royal-200 mb-1">{c.sectionLabel}</p>
                  <p className="text-[12.5px] text-slate-300 leading-relaxed font-serif whitespace-pre-wrap">{c.text.slice(0, 700)}{c.text.length > 700 ? '…' : ''}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <Card className="border-amber-500/20">
        <div className="flex items-start gap-3 text-[13px] text-slate-300 leading-relaxed">
          <FlaskConical size={16} className="text-amber-300 shrink-0 mt-0.5" />
          <p>
            Demonstration documents in this library are <strong>clearly labeled sample data</strong> written for testing the
            pipeline. They are not actual law and must never be cited as real statutory provisions. Uploaded documents keep
            their own content verbatim and are never modified by the pipeline.
          </p>
        </div>
      </Card>
    </div>
  );
}
