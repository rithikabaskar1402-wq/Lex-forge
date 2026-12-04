import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { DEMO_DOCUMENTS } from './demoCorpus';

export interface CorpusDocRow {
  id: string;
  title: string;
  jurisdiction: string;
  statute_name: string;
  content: string;
  file_type: string;
  is_demonstration: boolean;
  created_at: string;
}

export interface AnalysisRow {
  id: string;
  title: string;
  product_description: string;
  countries: string[];
  industry: string;
  data_types: string[];
  storage_locations: string[];
  cross_border_transfers: string;
  result: import('./types').AnalysisResult | null;
  created_at: string;
}

export interface AmendmentRow {
  id: string;
  title: string;
  jurisdiction: string;
  amended_text: string;
  target_document_id: string | null;
  analysis_id: string | null;
  result: import('./types').AmendmentResult | null;
  created_at: string;
}

export function useCorpus() {
  const [documents, setDocuments] = useState<CorpusDocRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const { data, error: err } = await supabase
      .from('legal_documents')
      .select('*')
      .order('created_at', { ascending: false });
    if (err) setError(err.message);
    else {
      setError(null);
      if ((!data || data.length === 0) && !sessionStorage.getItem('lexforge-seeded')) {
        sessionStorage.setItem('lexforge-seeded', '1');
        await supabase.from('legal_documents').insert(
          DEMO_DOCUMENTS.map((d) => ({
            title: d.title,
            jurisdiction: d.jurisdiction,
            statute_name: d.statute_name,
            content: d.content,
            file_type: 'demo',
            is_demonstration: true,
          })),
        );
        const { data: seeded } = await supabase
          .from('legal_documents')
          .select('*')
          .order('created_at', { ascending: false });
        setDocuments(seeded ?? []);
        return;
      }
      setDocuments(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { documents, loading, error, refresh };
}

export function useAnalyses() {
  const [analyses, setAnalyses] = useState<AnalysisRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('analyses')
      .select('*')
      .order('created_at', { ascending: false });
    setAnalyses(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { analyses, loading, refresh };
}

export function useAmendments() {
  const [amendments, setAmendments] = useState<AmendmentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const { data } = await supabase
      .from('simulated_amendments')
      .select('*')
      .order('created_at', { ascending: false });
    setAmendments(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { amendments, loading, refresh };
}
