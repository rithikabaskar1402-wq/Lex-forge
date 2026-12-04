/*
# Create LexForge tables (single-tenant, no auth)

1. New Tables
- `legal_documents` — uploaded legal corpus entries (statutes, regulations, PDFs/text extractions)
  - `id` (uuid, primary key)
  - `title` (text) — human-readable document name
  - `jurisdiction` (text) — country/jurisdiction the document belongs to
  - `statute_name` (text) — name of the statute or regulation
  - `content` (text) — extracted verbatim text of the document
  - `file_type` (text) — original upload type (pdf/txt/md/demo)
  - `is_demonstration` (boolean) — true for clearly-labeled sample demonstration data
  - `created_at` (timestamp)
- `analyses` — saved regulatory analysis runs
  - `id` (uuid, primary key)
  - `title` (text) — analysis name
  - `product_description` (text)
  - `countries` (text array) — operating jurisdictions
  - `industry` (text)
  - `data_types` (text array)
  - `storage_locations` (text array)
  - `cross_border_transfers` (text) — free-form transfer requirements
  - `result` (jsonb) — full multi-agent pipeline output (conflicts, architecture, verification)
  - `created_at` (timestamp)
- `simulated_amendments` — hypothetical regulatory amendments injected into the simulator
  - `id` (uuid, primary key)
  - `title` (text)
  - `jurisdiction` (text)
  - `amended_text` (text) — the amended statutory text (hypothetical)
  - `target_document_id` (uuid, nullable FK to legal_documents) — corpus doc it modifies
  - `analysis_id` (uuid, nullable FK to analyses) — analysis whose matrix was re-run
  - `result` (jsonb) — re-evaluation output (affected provisions, revised conflicts)
  - `created_at` (timestamp)

2. Security
- Enable RLS on all three tables.
- Grant SELECT/INSERT/DELETE to `anon` + `authenticated` (single-tenant, no sign-in).
- Policies allow anon + authenticated CRUD because this is a no-auth, shared demo app.
*/

CREATE TABLE IF NOT EXISTS legal_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  jurisdiction text NOT NULL DEFAULT 'Unspecified',
  statute_name text NOT NULL DEFAULT '',
  content text NOT NULL,
  file_type text NOT NULL DEFAULT 'txt',
  is_demonstration boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  product_description text NOT NULL DEFAULT '',
  countries text[] NOT NULL DEFAULT '{}',
  industry text NOT NULL DEFAULT '',
  data_types text[] NOT NULL DEFAULT '{}',
  storage_locations text[] NOT NULL DEFAULT '{}',
  cross_border_transfers text NOT NULL DEFAULT '',
  result jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS simulated_amendments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  jurisdiction text NOT NULL DEFAULT 'Unspecified',
  amended_text text NOT NULL,
  target_document_id uuid REFERENCES legal_documents(id) ON DELETE SET NULL,
  analysis_id uuid REFERENCES analyses(id) ON DELETE SET NULL,
  result jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE legal_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulated_amendments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON legal_documents, analyses, simulated_amendments TO anon, authenticated;
GRANT UPDATE ON analyses TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_legal_documents" ON legal_documents;
CREATE POLICY "anon_select_legal_documents" ON legal_documents FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_legal_documents" ON legal_documents;
CREATE POLICY "anon_insert_legal_documents" ON legal_documents FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_legal_documents" ON legal_documents;
CREATE POLICY "anon_delete_legal_documents" ON legal_documents FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_analyses" ON analyses;
CREATE POLICY "anon_select_analyses" ON analyses FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_analyses" ON analyses;
CREATE POLICY "anon_insert_analyses" ON analyses FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_analyses" ON analyses;
CREATE POLICY "anon_update_analyses" ON analyses FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_analyses" ON analyses;
CREATE POLICY "anon_delete_analyses" ON analyses FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_select_simulated_amendments" ON simulated_amendments;
CREATE POLICY "anon_select_simulated_amendments" ON simulated_amendments FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_simulated_amendments" ON simulated_amendments;
CREATE POLICY "anon_insert_simulated_amendments" ON simulated_amendments FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_simulated_amendments" ON simulated_amendments;
CREATE POLICY "anon_delete_simulated_amendments" ON simulated_amendments FOR DELETE
TO anon, authenticated USING (true);
