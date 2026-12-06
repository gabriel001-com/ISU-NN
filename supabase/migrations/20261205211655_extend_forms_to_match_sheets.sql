/*
# Extend medical forms and fire reports to match the Google Sheets templates

1. Purpose
The app's two record types are being restructured to match the official
Google Sheets templates provided by the user:

- "Fișă intervenție SMURD" (medical form) now includes: chronological data
  (intervention date, dispatcher call time, arrival time, departure time with
  patient, calculated response time, crew/vehicle), patient data (found state:
  conscious / unconscious / cardiac arrest), vital signs (pulse, systolic and
  diastolic blood pressure, SpO2), START triage code (P1 red / P2 yellow /
  P3 green / P0 black), performed maneuvers (oxygen therapy, cervical collar,
  splint immobilization, dressing/hemorrhage control, CPR) and observations.

- "Raport intervenție stingere" (fire report) now includes: event date,
  call time, arrival time, extinguishment time, calculated intervention
  duration, water source (network hydrant / cistern-natural source),
  vehicles used, persons saved, and tactical description.

2. Modified Tables
- `medical_forms` — new columns: intervention_date (date), call_time,
  arrival_time, departure_time, response_time, crew, found_state, pulse,
  ta_systolic, ta_diastolic, spo2 (all integer, nullable), triage_code,
  maneuvers (text array), observations. The `diagnosis` column becomes
  optional (NOT NULL is dropped) because the new template has no diagnosis
  field. No data is lost; all existing rows keep their values.
- `fire_reports` — new columns: event_date (date), call_time, arrival_time,
  extinguish_time, intervention_duration, water_source, vehicles_used,
  persons_saved (integer, nullable). The existing `intervention` column is
  reused as the tactical description; `cause` stays as the probable cause.

3. Security
- No policy changes: the new columns inherit the existing RLS setup, and the
  existing table-level GRANTs already cover new columns.
- Column types are only widened (NOT NULL removed); nothing is dropped or
  renamed, so no user data can be lost.

4. Notes
- All new columns are nullable so existing rows remain valid and the frontend
  can submit forms progressively.
- The `maneuvers` column is a Postgres text array; the frontend sends a JSON
  array of maneuver names and displays them joined.
*/

ALTER TABLE public.medical_forms
  ADD COLUMN IF NOT EXISTS intervention_date date,
  ADD COLUMN IF NOT EXISTS call_time text,
  ADD COLUMN IF NOT EXISTS arrival_time text,
  ADD COLUMN IF NOT EXISTS departure_time text,
  ADD COLUMN IF NOT EXISTS response_time text,
  ADD COLUMN IF NOT EXISTS crew text,
  ADD COLUMN IF NOT EXISTS found_state text,
  ADD COLUMN IF NOT EXISTS pulse integer,
  ADD COLUMN IF NOT EXISTS ta_systolic integer,
  ADD COLUMN IF NOT EXISTS ta_diastolic integer,
  ADD COLUMN IF NOT EXISTS spo2 integer,
  ADD COLUMN IF NOT EXISTS triage_code text,
  ADD COLUMN IF NOT EXISTS maneuvers text[],
  ADD COLUMN IF NOT EXISTS observations text;

ALTER TABLE public.medical_forms
  ALTER COLUMN diagnosis DROP NOT NULL;

ALTER TABLE public.fire_reports
  ADD COLUMN IF NOT EXISTS event_date date,
  ADD COLUMN IF NOT EXISTS call_time text,
  ADD COLUMN IF NOT EXISTS arrival_time text,
  ADD COLUMN IF NOT EXISTS extinguish_time text,
  ADD COLUMN IF NOT EXISTS intervention_duration text,
  ADD COLUMN IF NOT EXISTS water_source text,
  ADD COLUMN IF NOT EXISTS vehicles_used text,
  ADD COLUMN IF NOT EXISTS persons_saved integer;
