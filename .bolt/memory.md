# Project memory

## Product intent & audience

- LexForge — cross-jurisdictional regulatory conflict resolver: analyzes product features vs. multiple countries' regulations, detects legal conflicts, generates compliant architectures and downloadable compliance reports.
- Six-agent pipeline: retrieval → regulatory analysis → conflict detection → compliance architecture → citation verification → amendment monitoring.
- Audience: college project demonstration; must be functional, not a static mockup.

## Brand personality & voice

- Professional legal-tech: precise, authoritative, trustworthy.
- Legal safeguards are core to the voice: no fabricated citations, verbatim quotations only, UNVERIFIED flagging, hypothetical amendments clearly labeled.

## Visual design & UX direction

- Dark navy blue base with white text and subtle purple accents.
- Seven-view app shell: logo + navigation sidebar; Dashboard, New Regulatory Analysis, Legal Document Library, Conflict Matrix, Compliance Reports, Amendment Simulator, Analysis History.
- Conflict matrix shows jurisdiction pairs, verbatim requirements, conflict nature/severity, proposed resolution, verification status (UNVERIFIED shown in red).
- Amendment Simulator: side-by-side previous-vs-amended text, "hypothetical, not actual law" labeling throughout, version history.
- Responsive mobile→desktop; lucide-react icons for logos/icons.

## Decisions, constraints & rationale

- Implemented as React SPA (Vite + Tailwind + Supabase persistence) instead of requested Python/FastAPI/LangGraph/MongoDB stack — environment constraint; agent logic ported to frontend.
- Corpus persisted in Supabase; pre-loads three clearly-labeled demo statutes (Avernia, Borlandia, Caledon) with known conflicts (localization vs. export, encryption vs. lawful access, retention vs. erasure) for instant demos.
- Anti-fabrication: every citation re-matched character-for-character against corpus; unmatched claims marked UNVERIFIED; missing evidence flagged, not filled.
- Conflicts classified as direct vs. apparent; mandatory rights (erasure, breach notification) preserved.
- Reports downloadable via browser print-to-PDF with all nine required sections.
- Use `@/` path alias; JSX + Tailwind + lucide-react only (per `.bolt/prompt`).

## Open questions & assumptions

- Whether a real Python backend (LangGraph, ChromaDB, MongoDB, PyMuPDF) will be added later or frontend equivalence is accepted.
- LLM API integration depth — current pipeline may be rule-based/heuristic in frontend; confirm intended AI wiring.
- Demo statutes are fictional; real corpus ingestion quality for arbitrary PDFs unvalidated.