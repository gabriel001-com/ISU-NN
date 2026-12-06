/*
# Create ISU NN reporting tables

1. Purpose
This creates the database structure for the ISU NN application, which stores
two types of operational reports: medical forms ("fise medicale") and fire
extinguishing reports ("rapoarte stingere"). Each report belongs to a
specific week (identified by the year and ISO week number), so the app can
group reports by week and clear them at the end of the week.

2. New Tables
- `medical_forms`
  - `id` (uuid, primary key, auto-generated)
  - `week_year` (integer, not null) — the year of the reporting week
  - `week_number` (integer, not null) — the ISO week number (1-53)
  - `patient_name` (text, not null) — the name of the person attended
  - `age` (integer, optional) — the patient's age
  - `gender` (text, optional) — "M" or "F"
  - `diagnosis` (text, not null) — the medical diagnosis / nature of emergency
  - `intervention` (text, not null) — description of the medical intervention
  - `location` (text, not null) — where the intervention took place
  - `officer_name` (text, not null) — the crew member who filled the form
  - `transported` (boolean, default false) — whether the patient was transported to hospital
  - `created_at` (timestamp, auto) — when the form was submitted

- `fire_reports`
  - `id` (uuid, primary key, auto-generated)
  - `week_year` (integer, not null) — the year of the reporting week
  - `week_number` (integer, not null) — the ISO week number (1-53)
  - `location` (text, not null) — address or area of the fire
  - `fire_type` (text, not null) — type of fire (e.g. "incendiu locuință", "incendiu vegetație")
  - `vehicles_count` (integer, default 0) — number of fire vehicles deployed
  - `personnel_count` (integer, default 0) — number of personnel deployed
  - `area_affected` (text, optional) — estimated affected area (e.g. "120 mp")
  - `cause` (text, optional) — suspected or confirmed cause
  - `intervention` (text, not null) — description of the extinguishing intervention
  - `officer_name` (text, not null) — the officer who filed the report
  - `victim_count` (integer, default 0) — number of victims
  - `created_at` (timestamp, auto) — when the report was submitted

- `week_archives`
  - `id` (uuid, primary key, auto-generated)
  - `week_year` (integer, not null)
  - `week_number` (integer, not null)
  - `medical_forms_count` (integer) — how many medical forms existed when archived
  - `fire_reports_count` (integer) — how many fire reports existed when archived
  - `medical_forms_summary` (jsonb) — snapshot of all medical forms for that week
  - `fire_reports_summary` (jsonb) — snapshot of all fire reports for that week
  - `reset_by` (text) — name of the officer who performed the weekly reset
  - `created_at` (timestamp, auto) — when the reset happened

3. Security
- Row Level Security (RLS) is ENABLED on all three tables.
- The app has no sign-in screen: it runs entirely with the public (anon) key,
  so all policies target both `anon` and `authenticated` roles.
- Policies allow full CRUD (select, insert, update, delete) because the data
  is intentionally shared between all crew members and supervisors.
- The weekly reset deletes that week's rows; a row is first written into
  `week_archives` so nothing is lost permanently.
- Explicit GRANTs are given to `anon` and `authenticated` for all tables so
  the Supabase Data API can reach them.

4. Indexes
- Indexes on (`week_year`, `week_number`) for fast weekly grouping and resets.
- Index on `created_at` for chronological ordering.
*/

CREATE TABLE IF NOT EXISTS public.medical_forms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_year integer NOT NULL,
  week_number integer NOT NULL,
  patient_name text NOT NULL,
  age integer,
  gender text,
  diagnosis text NOT NULL,
  intervention text NOT NULL,
  location text NOT NULL,
  officer_name text NOT NULL,
  transported boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fire_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_year integer NOT NULL,
  week_number integer NOT NULL,
  location text NOT NULL,
  fire_type text NOT NULL,
  vehicles_count integer NOT NULL DEFAULT 0,
  personnel_count integer NOT NULL DEFAULT 0,
  area_affected text,
  cause text,
  intervention text NOT NULL,
  officer_name text NOT NULL,
  victim_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.week_archives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  week_year integer NOT NULL,
  week_number integer NOT NULL,
  medical_forms_count integer NOT NULL DEFAULT 0,
  fire_reports_count integer NOT NULL DEFAULT 0,
  medical_forms_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  fire_reports_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  reset_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_medical_forms_week ON public.medical_forms (week_year, week_number);
CREATE INDEX IF NOT EXISTS idx_fire_reports_week ON public.fire_reports (week_year, week_number);
CREATE INDEX IF NOT EXISTS idx_medical_forms_created ON public.medical_forms (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fire_reports_created ON public.fire_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_week_archives_week ON public.week_archives (week_year, week_number);

ALTER TABLE public.medical_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fire_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.week_archives ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.medical_forms TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fire_reports TO anon, authenticated;
GRANT SELECT, INSERT ON public.week_archives TO anon, authenticated;

DROP POLICY IF EXISTS " Anyone can view medical forms" ON public.medical_forms;
DROP POLICY IF EXISTS "Anyone can view medical forms" ON public.medical_forms;
DROP POLICY IF EXISTS "Anyone can add medical forms" ON public.medical_forms;
DROP POLICY IF EXISTS "Anyone can update medical forms" ON public.medical_forms;
DROP POLICY IF EXISTS "Anyone can delete medical forms" ON public.medical_forms;

DROP POLICY IF EXISTS "Anyone can view fire reports" ON public.fire_reports;
DROP POLICY IF EXISTS "Anyone can add fire reports" ON public.fire_reports;
DROP POLICY IF EXISTS "Anyone can update fire reports" ON public.fire_reports;
DROP POLICY IF EXISTS "Anyone can delete fire reports" ON public.fire_reports;

DROP POLICY IF EXISTS "Anyone can view week archives" ON public.week_archives;
DROP POLICY IF EXISTS "Anyone can add week archives" ON public.week_archives;

CREATE POLICY "Anyone can view medical forms"
ON public.medical_forms FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can add medical forms"
ON public.medical_forms FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update medical forms"
ON public.medical_forms FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete medical forms"
ON public.medical_forms FOR DELETE
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can view fire reports"
ON public.fire_reports FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can add fire reports"
ON public.fire_reports FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Anyone can update fire reports"
ON public.fire_reports FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Anyone can delete fire reports"
ON public.fire_reports FOR DELETE
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can view week archives"
ON public.week_archives FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Anyone can add week archives"
ON public.week_archives FOR INSERT
TO anon, authenticated
WITH CHECK (true);
