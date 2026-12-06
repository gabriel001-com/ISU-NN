import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type MedicalForm = {
  id: string;
  week_year: number;
  week_number: number;
  patient_name: string;
  age: number | null;
  gender: string | null;
  diagnosis: string | null;
  intervention: string;
  location: string;
  officer_name: string;
  transported: boolean;
  intervention_date: string | null;
  call_time: string | null;
  arrival_time: string | null;
  departure_time: string | null;
  response_time: string | null;
  crew: string | null;
  found_state: string | null;
  pulse: number | null;
  ta_systolic: number | null;
  ta_diastolic: number | null;
  spo2: number | null;
  triage_code: string | null;
  maneuvers: string[] | null;
  conditions: string[] | null;
  observations: string | null;
  created_at: string;
};

export type FireReport = {
  id: string;
  week_year: number;
  week_number: number;
  location: string;
  fire_type: string;
  vehicles_count: number;
  personnel_count: number;
  area_affected: string | null;
  cause: string | null;
  intervention: string;
  officer_name: string;
  victim_count: number;
  event_date: string | null;
  call_time: string | null;
  arrival_time: string | null;
  extinguish_time: string | null;
  intervention_duration: string | null;
  water_source: string | null;
  vehicles_used: string | null;
  persons_saved: number | null;
  created_at: string;
};

export type WeekArchive = {
  id: string;
  week_year: number;
  week_number: number;
  medical_forms_count: number;
  fire_reports_count: number;
  reset_by: string;
  created_at: string;
};

export type NewMedicalForm = Omit<MedicalForm, 'id' | 'created_at'>;
export type NewFireReport = Omit<FireReport, 'id' | 'created_at'>;
