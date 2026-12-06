/*
# Make medical form intervention description optional

1. Purpose
The "Fișă intervenție SMURD" template has no free-text intervention field —
interventions are recorded as maneuvers (checkboxes) plus observations.
The `intervention` column on `medical_forms` therefore becomes optional so
the form can match the template exactly.

2. Modified Tables
- `medical_forms`: drops the NOT NULL constraint on `intervention`.
  No data is modified or removed.

3. Security
- No policy or grant changes.
*/

ALTER TABLE public.medical_forms
  ALTER COLUMN intervention DROP NOT NULL;
