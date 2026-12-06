# Project memory

## Product intent & audience

- Internal web app for **ISU NN** (Romanian emergency services unit) to manage operational records: **fișe medicale** (structured as **Fișă intervenție SMURD**) and **rapoarte de stingere** (fire intervention reports).
- Weekly workflow: superior officers reset active records at end of each week; records auto-archived before reset, with a visible reset archive.
- Audience: field officers/paramedics entering records; superior officers with elevated access (supervisor panel gated by access code).

## Brand personality & voice

- Institutional, formal, operational — Romanian-language UI and domain terminology (fișă medicală, raport de stingere, săptămână).
- Utility-first: clarity and speed of data entry over decoration.

## Visual design & UX direction

- Data-entry-centric screens: multi-section forms mirroring official paper/Sheets templates, plus card/list views of active records.
- SMURD form: 5 sections — cronological data, patient data, vital signs, START triage (incl. bifabile manevre + 24 afecțiuni checkbox list), observations. Fire report: 4 sections — location/type, operative times, forces & means, tactical description.
- Afecțiuni list (24 items: Hipotermie, Hipertermie, Deshidratare, Arsuri, Intoxicație, Inhalare de fum, Șoc traumatic, Hemoragie, Fractură suspectată, traumatisme craniene/toracice/abdominale, Luxație, Entorsă, Convulsii, Pierderea conștienței, Dificultăți respiratorii, Durere toracică, Reacție alergică, SCR, Înec, Electrocutare, Mușcătură/Înțepătură, Alte afecțiuni) rendered in multi-column checkbox grid under manevre; selections shown on record cards at „Afecțiuni" row.
- Computed fields shown automatically: **timp de răspuns** (call→arrival) on medical form; **timp de intervenție** (arrival→liquidation) on fire report.
- Vital-signs alerts: automatic NORMAL/ANORMAL badge for SpO2 based on template limits.
- Color-coded triage tags (Roșu P1, Galben P2, Verde P3, Negru P0) and victim/saved summary badges on record cards.
- Supervisor panel („Panou ofițeri") separate from entry flow: weekly statistics, reset button, archive listing.
- Records auto-tagged with current week number for weekly grouping/resetting.

## Decisions, constraints & rationale

- Stack: Vite + React (JSX, Tailwind, lucide-react), per `.bolt/prompt` global instructions; `@/` path alias → `src/`.
- Backend: **Supabase**; tables for medical forms and extinguishing reports.
- Form schemas mirror user's official Google Sheets templates (fișe medicale/SMURD + stingere); DB fields and forms rewritten to match exactly.
- Afecțiuni checkboxes stored as a DB column on the medical table (added with this feature); saved with the record and surfaced on cards.
- Weekly reset is destructive on active lists but safe: everything archived before deletion; archive persists and remains viewable.
- Supervisor access via shared access code **ISUNNOFITERI001** — lightweight auth, not user accounts.
- Legacy records saved before schema updates remain in DB with old field shapes (known compatibility caveat).

## Open questions & assumptions

- Exact weekly reset time/day not specified; ISO week tagging assumed.
- No roles beyond supervisor gate; multi-user auditing/authenticity of entries not addressed.
- Whether legacy old-format records need migration or display handling is unresolved.