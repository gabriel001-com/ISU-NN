import { useState, useEffect, useCallback } from 'react';
import { Flame, HeartPulse, Archive, Users, FileText, ShieldCheck, Loader2, Trash2, AlertTriangle, RotateCcw, Printer, X, CheckCircle2 } from 'lucide-react';
import { supabase, type MedicalForm, type FireReport, type WeekArchive } from '@/lib/supabase';
import { currentWeek } from '@/lib/week';

type Tab = 'medical' | 'fire' | 'officer';

const ACCESS_CODE = 'ISUNNOFITERI001';

const FOUND_STATES = ['Conștient', 'Inconștient', 'SCR'];
const TRIAGE_CODES = [
  { code: 'ROȘU (P1)', cls: 'bg-red-500/15 text-red-300 border-red-500/40' },
  { code: 'GALBEN (P2)', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  { code: 'VERDE (P3)', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  { code: 'NEGRU (P0)', cls: 'bg-slate-500/15 text-slate-300 border-slate-500/40' },
];
const MANEUVERS = ['Oxigenoterapie', 'Guler cervical', 'Imobilizare atele', 'Pansament / Hemoragie', 'CPR / Resuscitare'];
const CONDITIONS = [
  'Hipotermie',
  'Hipertermie',
  'Deshidratare',
  'Arsuri',
  'Intoxicație',
  'Inhalare de fum',
  'Șoc traumatic',
  'Hemoragie',
  'Fractură suspectată',
  'Traumatisme craniene',
  'Traumatisme toracice',
  'Traumatisme abdominale',
  'Luxație',
  'Entorsă',
  'Convulsii',
  'Pierderea stării de conștiență',
  'Dificultăți respiratorii',
  'Durere toracică',
  'Reacție alergică',
  'Stop cardio-respirator',
  'Înec / Aproape înec',
  'Electrocutare',
  'Mușcătură / Înțepătură de animal',
  'Alte afecțiuni',
];
const FIRE_TYPES = ['Rezidențial', 'Industrial', 'Vegetație', 'Altele'];
const WATER_SOURCES = ['Hidrant Rețea', 'Cisternă / Sursă Nat.'];

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function minutesBetween(start: string, end: string): string {
  if (!start.trim() || !end.trim()) return '';
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return '';
  const mins = eh * 60 + em - (sh * 60 + sm);
  return `${mins} minute`;
}

function emptyMedicalForm(week: { year: number; week: number }) {
  return {
    week_year: week.year,
    week_number: week.week,
    intervention_date: todayISO(),
    call_time: '',
    arrival_time: '',
    departure_time: '',
    response_time: '',
    crew: '',
    patient_name: '',
    age: '',
    gender: 'M',
    location: '',
    found_state: FOUND_STATES[0],
    pulse: '',
    ta_systolic: '',
    ta_diastolic: '',
    spo2: '',
    triage_code: '',
    maneuvers: [] as string[],
    conditions: [] as string[],
    observations: '',
    officer_name: '',
    transported: false,
  };
}

function emptyFireReport(week: { year: number; week: number }) {
  return {
    week_year: week.year,
    week_number: week.week,
    event_date: todayISO(),
    location: '',
    fire_type: FIRE_TYPES[0],
    call_time: '',
    arrival_time: '',
    extinguish_time: '',
    intervention_duration: '',
    cause: '',
    vehicles_count: 1,
    personnel_count: 4,
    water_source: WATER_SOURCES[0],
    vehicles_used: '',
    persons_saved: 0,
    victim_count: 0,
    intervention: '',
    officer_name: '',
    area_affected: '',
  };
}

export default function App() {
  const [tab, setTab] = useState<Tab>('medical');
  const [week] = useState(() => currentWeek());
  const [medicalForms, setMedicalForms] = useState<MedicalForm[]>([]);
  const [fireReports, setFireReports] = useState<FireReport[]>([]);
  const [archives, setArchives] = useState<WeekArchive[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [officerPin, setOfficerPin] = useState('');
  const [officerUnlocked, setOfficerUnlocked] = useState(false);
  const [showMedicalForm, setShowMedicalForm] = useState(false);
  const [showFireForm, setShowFireForm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetOfficerName, setResetOfficerName] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetDone, setResetDone] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [medicalRes, fireRes, archivesRes] = await Promise.all([
      supabase.from('medical_forms').select('*').order('created_at', { ascending: false }),
      supabase.from('fire_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('week_archives').select('*').order('created_at', { ascending: false }).limit(50),
    ]);
    if (medicalRes.error || fireRes.error || archivesRes.error) {
      setError('Nu s-au putut încărca datele. Verificați conexiunea.');
      console.error(medicalRes.error || fireRes.error || archivesRes.error);
    }
    setMedicalForms(medicalRes.data ?? []);
    setFireReports(fireRes.data ?? []);
    setArchives(archivesRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const thisWeekMedical = medicalForms.filter(
    (f) => f.week_year === week.year && f.week_number === week.week
  );
  const thisWeekFire = fireReports.filter(
    (r) => r.week_year === week.year && r.week_number === week.week
  );

  const deleteMedical = async (id: string) => {
    setMedicalForms((prev) => prev.filter((f) => f.id !== id));
    await supabase.from('medical_forms').delete().eq('id', id);
  };

  const deleteFire = async (id: string) => {
    setFireReports((prev) => prev.filter((r) => r.id !== id));
    await supabase.from('fire_reports').delete().eq('id', id);
  };

  const handleWeeklyReset = async () => {
    if (!resetOfficerName.trim()) return;
    setResetBusy(true);
    try {
      const snapshotMedical = thisWeekMedical;
      const snapshotFire = thisWeekFire;
      const { error: archiveError } = await supabase.from('week_archives').insert({
        week_year: week.year,
        week_number: week.week,
        medical_forms_count: snapshotMedical.length,
        fire_reports_count: snapshotFire.length,
        medical_forms_summary: snapshotMedical,
        fire_reports_summary: snapshotFire,
        reset_by: resetOfficerName.trim(),
      });
      if (archiveError) throw archiveError;

      const { error: medicalDeleteError } = await supabase
        .from('medical_forms')
        .delete()
        .eq('week_year', week.year)
        .eq('week_number', week.week);
      if (medicalDeleteError) throw medicalDeleteError;

      const { error: fireDeleteError } = await supabase
        .from('fire_reports')
        .delete()
        .eq('week_year', week.year)
        .eq('week_number', week.week);
      if (fireDeleteError) throw fireDeleteError;

      setResetDone(`Săptămâna ${week.week}/${week.year} a fost arhivată și resetată cu succes.`);
      setResetOfficerName('');
      setShowResetConfirm(false);
      await loadData();
    } catch (e) {
      setError('Resetarea a eșuat. Datele săptămânii au rămas intacte.');
      console.error(e);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-red-950 text-slate-100">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-600 shadow-lg shadow-red-900/40">
              <Flame className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">ISU NN</h1>
              <p className="text-xs text-slate-400">Inspectoratul pentru Situații de Urgență</p>
            </div>
          </div>
          <div className="ml-auto rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-medium text-slate-300">
            Săptămâna {week.week} / {week.year}
          </div>
        </div>
        <nav className="mx-auto max-w-7xl px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {([
            { id: 'medical' as Tab, label: 'Fișe medicale', icon: HeartPulse },
            { id: 'fire' as Tab, label: 'Rapoarte stingere', icon: Flame },
            { id: 'officer' as Tab, label: 'Panou ofițeri', icon: ShieldCheck },
          ]).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab === id
                  ? 'border-red-500 text-white'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {error && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {error}
            <button onClick={loadData} className="ml-auto underline hover:no-underline">
              Reîncearcă
            </button>
          </div>
        )}
        {resetDone && (
          <div className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {resetDone}
            <button onClick={() => setResetDone(null)} className="ml-auto">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {tab === 'medical' && (
          <section>
            <SectionHeader
              icon={HeartPulse}
              title="Fișe medicale"
              subtitle="Intervenții medicale înregistrate săptămâna aceasta"
              count={thisWeekMedical.length}
              actionLabel="Fișă nouă"
              onAction={() => setShowMedicalForm(true)}
            />
            {loading ? <LoadingSkeleton /> : <MedicalList forms={thisWeekMedical} onDelete={deleteMedical} />}
          </section>
        )}

        {tab === 'fire' && (
          <section>
            <SectionHeader
              icon={Flame}
              title="Rapoarte stingere"
              subtitle="Intervenții de stingere înregistrate săptămâna aceasta"
              count={thisWeekFire.length}
              actionLabel="Raport nou"
              onAction={() => setShowFireForm(true)}
            />
            {loading ? <LoadingSkeleton /> : <FireList reports={thisWeekFire} onDelete={deleteFire} />}
          </section>
        )}

        {tab === 'officer' && (
          <section className="space-y-6">
            {!officerUnlocked ? (
              <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-white/5 p-8 shadow-xl">
                <div className="mb-6 flex items-center justify-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15">
                    <ShieldCheck className="h-6 w-6 text-red-400" />
                  </div>
                </div>
                <h2 className="text-center text-xl font-bold">Acces ofițeri superiori</h2>
                <p className="mt-2 text-center text-sm text-slate-400">
                  Introduceți codul de acces pentru a gestiona resetările săptămânale.
                </p>
                <input
                  type="password"
                  value={officerPin}
                  onChange={(e) => setOfficerPin(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && officerPin === ACCESS_CODE && setOfficerUnlocked(true)}
                  placeholder="Cod de acces"
                  className="mt-6 w-full rounded-lg border border-white/10 bg-slate-900 px-4 py-3 text-center text-lg tracking-widest outline-none focus:border-red-500"
                />
                <button
                  onClick={() => officerPin === ACCESS_CODE && setOfficerUnlocked(true)}
                  className="mt-4 w-full rounded-lg bg-gradient-to-r from-red-600 to-orange-600 py-3 font-semibold text-white transition hover:opacity-90"
                >
                  Deblochează panoul
                </button>
                {officerPin && officerPin !== ACCESS_CODE && (
                  <p className="mt-3 text-center text-xs text-red-400">Cod incorect</p>
                )}
              </div>
            ) : (
              <>
                <div className="rounded-2xl border border-red-500/25 bg-gradient-to-br from-red-950/60 to-slate-900 p-6 shadow-xl">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/15">
                      <RotateCcw className="h-6 w-6 text-red-400" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold">Resetare săptămânală</h2>
                      <p className="text-sm text-slate-400">
                        Arhivează și golește toate fișele și rapoartele din săptămâna curentă
                        ({week.week}/{week.year}).
                      </p>
                    </div>
                    <button
                      onClick={() => setShowResetConfirm(true)}
                      className="ml-auto flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 px-5 py-2.5 font-semibold text-white transition hover:opacity-90"
                    >
                      <Trash2 className="h-4 w-4" />
                      Resetează săptămâna
                    </button>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <StatCard icon={HeartPulse} label="Fișe medicale" value={thisWeekMedical.length} />
                    <StatCard icon={Flame} label="Rapoarte stingere" value={thisWeekFire.length} />
                    <StatCard icon={Users} label="Personal angajat" value={thisWeekFire.reduce((s, r) => s + r.personnel_count, 0)} />
                    <StatCard icon={Users} label="Victime" value={thisWeekFire.reduce((s, r) => s + r.victim_count, 0)} />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
                  <div className="mb-4 flex items-center gap-3">
                    <Archive className="h-5 w-5 text-slate-400" />
                    <h3 className="font-bold">Arhiva resetărilor</h3>
                  </div>
                  {archives.length === 0 ? (
                    <p className="text-sm text-slate-400">Nu există încă resetări arhivate.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wide text-slate-400">
                            <th className="pb-3 pr-4">Săptămâna</th>
                            <th className="pb-3 pr-4">Fișe medicale</th>
                            <th className="pb-3 pr-4">Rapoarte stingere</th>
                            <th className="pb-3 pr-4">Resetat de</th>
                            <th className="pb-3">Data resetării</th>
                          </tr>
                        </thead>
                        <tbody>
                          {archives.map((a) => (
                            <tr key={a.id} className="border-b border-white/5 last:border-0">
                              <td className="py-3 pr-4 font-medium">{a.week_number}/{a.week_year}</td>
                              <td className="py-3 pr-4">{a.medical_forms_count}</td>
                              <td className="py-3 pr-4">{a.fire_reports_count}</td>
                              <td className="py-3 pr-4">{a.reset_by}</td>
                              <td className="py-3">{new Date(a.created_at).toLocaleString('ro-RO')}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl">
                  <div className="mb-4 flex items-center gap-3">
                    <Printer className="h-5 w-5 text-slate-400" />
                    <h3 className="font-bold">Raport complet săptămâna curentă</h3>
                  </div>
                  <p className="mb-4 text-sm text-slate-400">
                    Toate fișele și rapoartele săptămânii curente ({week.week}/{week.year}).
                  </p>
                  <WeeklySummary medical={thisWeekMedical} fire={thisWeekFire} week={week} />
                </div>
              </>
            )}
          </section>
        )}
      </main>

      {showMedicalForm && (
        <MedicalFormModal
          week={week}
          onClose={() => setShowMedicalForm(false)}
          onSaved={async (form) => {
            const { data, error } = await supabase.from('medical_forms').insert(form).select();
            if (error) {
              setError('Fișa nu a putut fi salvată: ' + error.message);
              return;
            }
            if (data) setMedicalForms((prev) => [data[0], ...prev]);
            setShowMedicalForm(false);
          }}
        />
      )}

      {showFireForm && (
        <FireReportModal
          week={week}
          onClose={() => setShowFireForm(false)}
          onSaved={async (report) => {
            const { data, error } = await supabase.from('fire_reports').insert(report).select();
            if (error) {
              setError('Raportul nu a putut fi salvat: ' + error.message);
              return;
            }
            if (data) setFireReports((prev) => [data[0], ...prev]);
            setShowFireForm(false);
          }}
        />
      )}

      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-red-400" />
              <h3 className="text-lg font-bold">Confirmați resetarea</h3>
            </div>
            <p className="text-sm text-slate-300">
              Săptămâna {week.week}/{week.year} va fi arhivată, apoi toate cele{' '}
              <strong>{thisWeekMedical.length + thisWeekFire.length}</strong> înregistrări vor fi
              șterse din listele active. Acțiunea nu poate fi anulată.
            </p>
            <label className="mt-4 block text-sm font-medium text-slate-300">
              Numele ofițerului care efectuează resetarea
            </label>
            <input
              value={resetOfficerName}
              onChange={(e) => setResetOfficerName(e.target.value)}
              placeholder="ex. Cpt. Popescu Andrei"
              className="mt-2 w-full rounded-lg border border-white/10 bg-slate-950 px-4 py-2.5 outline-none focus:border-red-500"
            />
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 rounded-lg border border-white/10 py-2.5 font-medium text-slate-300 transition hover:bg-white/5"
              >
                Anulează
              </button>
              <button
                onClick={handleWeeklyReset}
                disabled={resetBusy || !resetOfficerName.trim()}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-600 py-2.5 font-semibold text-white transition hover:bg-red-500 disabled:opacity-40"
              >
                {resetBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                {resetBusy ? 'Se resetează…' : 'Confirmă resetarea'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  count,
  actionLabel,
  onAction,
}: {
  icon: typeof Flame;
  title: string;
  subtitle: string;
  count: number;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 border border-white/10">
          <Icon className="h-5 w-5 text-red-400" />
        </div>
        <div>
          <h2 className="text-xl font-bold">{title}</h2>
          <p className="text-sm text-slate-400">{subtitle}</p>
        </div>
      </div>
      <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold">
        {count} înregistrări
      </span>
      <button
        onClick={onAction}
        className="ml-auto flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
      >
        <FileText className="h-4 w-4" />
        {actionLabel}
      </button>
    </div>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: typeof Flame; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="h-24 animate-pulse rounded-xl bg-white/5" />
      ))}
    </div>
  );
}

function MedicalList({ forms, onDelete }: { forms: MedicalForm[]; onDelete: (id: string) => void }) {
  if (forms.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-12 text-center text-slate-400">
        <HeartPulse className="mx-auto mb-3 h-10 w-10 opacity-40" />
        <p className="font-medium">Nu există fișe medicale săptămâna aceasta.</p>
        <p className="text-sm">Adăugați prima fișă cu butonul „Fișă nouă”.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {forms.map((f) => (
        <div key={f.id} className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-red-500/30 hover:bg-white/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-white">{f.patient_name}</h3>
              <p className="text-xs text-slate-400">
                {f.age ?? '—'} ani · {f.gender === 'F' ? 'Feminin' : 'Masculin'} ·{' '}
                {f.intervention_date
                  ? new Date(f.intervention_date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })
                  : new Date(f.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })}
                {f.arrival_time ? ` · sosire ${f.arrival_time}` : ''}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {f.triage_code && (
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  TRIAGE_CODES.find((t) => t.code === f.triage_code)?.cls ?? 'border-white/10 text-slate-300'
                }`}>
                  {f.triage_code}
                </span>
              )}
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                f.transported ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
              }`}>
                {f.transported ? 'Transportat la spital' : 'Tratat la fața locului'}
              </span>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
            {[
              { label: 'Puls', value: f.pulse },
              { label: 'TA', value: f.ta_systolic != null && f.ta_diastolic != null ? `${f.ta_systolic}/${f.ta_diastolic}` : null },
              { label: 'SpO2', value: f.spo2 },
              { label: 'Stare', value: f.found_state },
            ].map((v) => (
              <div key={v.label} className="rounded-lg bg-slate-900/60 p-2.5">
                <span className="text-slate-400">{v.label}</span>
                <p className="truncate text-sm font-bold">{v.value ?? '—'}</p>
              </div>
            ))}
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            {f.crew && <div><dt className="inline font-medium text-slate-300">Echipaj: </dt><dd className="inline text-slate-400">{f.crew}</dd></div>}
            <div><dt className="inline font-medium text-slate-300">Locație: </dt><dd className="inline text-slate-400">{f.location}</dd></div>
            {f.maneuvers && f.maneuvers.length > 0 && (
              <div><dt className="inline font-medium text-slate-300">Manevre: </dt><dd className="inline text-slate-400">{f.maneuvers.join(', ')}</dd></div>
            )}
            {f.conditions && f.conditions.length > 0 && (
              <div><dt className="inline font-medium text-slate-300">Afecțiuni: </dt><dd className="inline text-slate-400">{f.conditions.join(', ')}</dd></div>
            )}
            {f.observations && <div><dt className="inline font-medium text-slate-300">Observații: </dt><dd className="inline text-slate-400">{f.observations}</dd></div>}
            <div><dt className="inline font-medium text-slate-300">Ofițer: </dt><dd className="inline text-slate-400">{f.officer_name}</dd></div>
          </dl>
          <button
            onClick={() => onDelete(f.id)}
            className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" /> Șterge fișa
          </button>
        </div>
      ))}
    </div>
  );
}

function FireList({ reports, onDelete }: { reports: FireReport[]; onDelete: (id: string) => void }) {
  if (reports.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-12 text-center text-slate-400">
        <Flame className="mx-auto mb-3 h-10 w-10 opacity-40" />
        <p className="font-medium">Nu există rapoarte de stingere săptămâna aceasta.</p>
        <p className="text-sm">Adăugați primul raport cu butonul „Raport nou”.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {reports.map((r) => (
        <div key={r.id} className="group rounded-2xl border border-white/10 bg-white/5 p-5 transition hover:border-red-500/30 hover:bg-white/10">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-white">{r.fire_type}</h3>
              <p className="text-xs text-slate-400">
                {r.location} ·{' '}
                {r.event_date
                  ? new Date(r.event_date).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })
                  : new Date(r.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })}
                {r.intervention_duration ? ` · ${r.intervention_duration}` : ''}
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              {r.persons_saved != null && r.persons_saved > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                  {r.persons_saved} {r.persons_saved === 1 ? 'persoană salvată' : 'persoane salvate'}
                </span>
              )}
              {r.victim_count > 0 && (
                <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-300">
                  {r.victim_count} {r.victim_count === 1 ? 'victimă' : 'victime'}
                </span>
              )}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-slate-900/60 p-2.5">
              <span className="text-slate-400">Autospeciale</span>
              <p className="text-base font-bold">{r.vehicles_count}</p>
            </div>
            <div className="rounded-lg bg-slate-900/60 p-2.5">
              <span className="text-slate-400">Servanți</span>
              <p className="text-base font-bold">{r.personnel_count}</p>
            </div>
          </div>
          <dl className="mt-3 space-y-1.5 text-sm">
            {r.water_source && <div><dt className="inline font-medium text-slate-300">Sursă apă: </dt><dd className="inline text-slate-400">{r.water_source}</dd></div>}
            {r.vehicles_used && <div><dt className="inline font-medium text-slate-300">Autospeciale folosite: </dt><dd className="inline text-slate-400">{r.vehicles_used}</dd></div>}
            {r.area_affected && <div><dt className="inline font-medium text-slate-300">Suprafață: </dt><dd className="inline text-slate-400">{r.area_affected}</dd></div>}
            {r.cause && <div><dt className="inline font-medium text-slate-300">Cauză probabilă: </dt><dd className="inline text-slate-400">{r.cause}</dd></div>}
            {r.intervention && <div><dt className="inline font-medium text-slate-300">Descriere tactică: </dt><dd className="inline text-slate-400">{r.intervention}</dd></div>}
            <div><dt className="inline font-medium text-slate-300">Ofițer: </dt><dd className="inline text-slate-400">{r.officer_name}</dd></div>
          </dl>
          <button
            onClick={() => onDelete(r.id)}
            className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" /> Șterge raportul
          </button>
        </div>
      ))}
    </div>
  );
}

function WeeklySummary({
  medical,
  fire,
  week,
}: {
  medical: MedicalForm[];
  fire: FireReport[];
  week: { year: number; week: number };
}) {
  return (
    <div className="space-y-6 text-sm">
      <div>
        <h4 className="mb-2 font-semibold text-slate-200">
          Fișe medicale ({medical.length}) — Săptămâna {week.week}/{week.year}
        </h4>
        {medical.length === 0 ? (
          <p className="text-slate-500">Nicio fișă înregistrată.</p>
        ) : (
          <ol className="list-inside list-decimal space-y-1 text-slate-400">
            {medical.map((f) => (
              <li key={f.id}>
                {f.patient_name} — {f.found_state ?? '—'}
                {f.triage_code ? `, ${f.triage_code}` : ''} ({f.intervention_date
                  ? new Date(f.intervention_date).toLocaleDateString('ro-RO')
                  : new Date(f.created_at).toLocaleDateString('ro-RO')})
              </li>
            ))}
          </ol>
        )}
      </div>
      <div>
        <h4 className="mb-2 font-semibold text-slate-200">
          Rapoarte stingere ({fire.length}) — Săptămâna {week.week}/{week.year}
        </h4>
        {fire.length === 0 ? (
          <p className="text-slate-500">Niciun raport înregistrat.</p>
        ) : (
          <ol className="list-inside list-decimal space-y-1 text-slate-400">
            {fire.map((r) => (
              <li key={r.id}>
                {r.fire_type}, {r.location} — {r.vehicles_count} vehicule, {r.personnel_count} personal ({new Date(r.created_at).toLocaleDateString('ro-RO')})
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function MedicalFormModal({
  week,
  onClose,
  onSaved,
}: {
  week: { year: number; week: number };
  onClose: () => void;
  onSaved: (form: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState(emptyMedicalForm(week));
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean | string[]) => setForm((p) => ({ ...p, [k]: v }));
  const valid = form.patient_name.trim() && form.location.trim() && form.officer_name.trim();

  const vitals = [
    { key: 'pulse', label: 'Puls (bpm)', normal: [60, 100] as const, value: form.pulse },
    { key: 'ta_systolic', label: 'TA Sistolică (mmHg)', normal: [90, 140] as const, value: form.ta_systolic },
    { key: 'ta_diastolic', label: 'TA Diastolică (mmHg)', normal: [60, 90] as const, value: form.ta_diastolic },
    { key: 'spo2', label: 'Saturație SpO2 (%)', normal: [95, 100] as const, value: form.spo2 },
  ];

  return (
    <Modal title="Fișă intervenție SMURD" wide onClose={onClose}>
      <SectionTitle n={1} title="Date cronologice" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Data intervenției">
          <input type="date" className={inputCls} value={form.intervention_date} onChange={(e) => set('intervention_date', e.target.value)} />
        </Field>
        <Field label="Ora apel dispecerat">
          <input type="time" className={inputCls} value={form.call_time} onChange={(e) => set('call_time', e.target.value)} />
        </Field>
        <Field label="Echipaj / Autospecială">
          <input className={inputCls} value={form.crew} onChange={(e) => set('crew', e.target.value)} />
        </Field>
        <Field label="Ora sosire la loc">
          <input type="time" className={inputCls} value={form.arrival_time} onChange={(e) => set('arrival_time', e.target.value)} />
        </Field>
        <Field label="Ora plecare cu pacient">
          <input type="time" className={inputCls} value={form.departure_time} onChange={(e) => set('departure_time', e.target.value)} />
        </Field>
        <Field label="Timp răspuns (calculat)">
          <input readOnly className={`${inputCls} opacity-70`} placeholder="—" value={minutesBetween(form.call_time, form.arrival_time) || '—'} />
        </Field>
      </div>

      <SectionTitle n={2} title="Date pacient" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Nume și prenume" required>
          <input className={inputCls} value={form.patient_name} onChange={(e) => set('patient_name', e.target.value)} />
        </Field>
        <Field label="Vârstă">
          <input type="number" className={inputCls} value={form.age} onChange={(e) => set('age', e.target.value)} />
        </Field>
        <Field label="Sex">
          <select className={inputCls} value={form.gender} onChange={(e) => set('gender', e.target.value)}>
            <option value="M">M</option>
            <option value="F">F</option>
          </select>
        </Field>
        <Field label="Locația evenimentului" required>
          <input className={inputCls} value={form.location} onChange={(e) => set('location', e.target.value)} />
        </Field>
        <Field label="Stare la găsire">
          <select className={inputCls} value={form.found_state} onChange={(e) => set('found_state', e.target.value)}>
            {FOUND_STATES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <SectionTitle n={3} title="Constante vitale" />
      <div className="grid gap-4 sm:grid-cols-4">
        {vitals.map((v) => {
          const num = Number(v.value);
          const abnormal = v.value !== '' && (num < v.normal[0] || num > v.normal[1]);
          return (
            <Field key={v.key} label={`${v.label} (${v.normal[0]}–${v.normal[1]})`}>
              <input type="number" className={inputCls} value={v.value} onChange={(e) => set(v.key, e.target.value)} />
              {v.value !== '' && (
                <span className={`mt-1 block text-xs font-semibold ${abnormal ? 'text-red-400' : 'text-emerald-400'}`}>
                  {abnormal ? 'ANORMAL' : 'NORMAL'}
                </span>
              )}
            </Field>
          );
        })}
      </div>

      <SectionTitle n={4} title="Triaj (START) și manevre efectuate" />
      <div className="flex flex-wrap gap-2">
        {TRIAGE_CODES.map(({ code, cls }) => (
          <button
            key={code}
            type="button"
            onClick={() => set('triage_code', form.triage_code === code ? '' : code)}
            className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
              form.triage_code === code ? cls : 'border-white/10 text-slate-400 hover:border-white/30'
            }`}
          >
            {code}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {MANEUVERS.map((m) => (
          <label key={m} className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 accent-red-500"
              checked={form.maneuvers.includes(m)}
              onChange={(e) =>
                set('maneuvers', e.target.checked ? [...form.maneuvers, m] : form.maneuvers.filter((x) => x !== m))
              }
            />
            {m}
          </label>
        ))}
      </div>
      <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Afecțiuni identificate</p>
      <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {CONDITIONS.map((c) => (
          <label key={c} className="flex items-center gap-2 text-sm text-slate-300">
            <input
              type="checkbox"
              className="h-4 w-4 accent-red-500"
              checked={form.conditions.includes(c)}
              onChange={(e) =>
                set('conditions', e.target.checked ? [...form.conditions, c] : form.conditions.filter((x) => x !== c))
              }
            />
            {c}
          </label>
        ))}
      </div>

      <SectionTitle n={5} title="Observații / evoluție pacient" />
      <textarea rows={3} className={inputCls} value={form.observations} onChange={(e) => set('observations', e.target.value)} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Nume ofițer / echipaj" required>
          <input className={inputCls} value={form.officer_name} onChange={(e) => set('officer_name', e.target.value)} />
        </Field>
        <label className="mt-2 flex items-center gap-3 text-sm text-slate-300 sm:mt-8">
          <input type="checkbox" checked={form.transported} onChange={(e) => set('transported', e.target.checked)} className="h-4 w-4 accent-red-500" />
          Pacientul a fost transportat la spital
        </label>
      </div>

      <SubmitButton
        disabled={!valid || busy}
        busy={busy}
        label="Salvează fișa"
        onClick={async () => {
          setBusy(true);
          await onSaved({
            ...form,
            age: form.age === '' ? null : Number(form.age),
            pulse: form.pulse === '' ? null : Number(form.pulse),
            ta_systolic: form.ta_systolic === '' ? null : Number(form.ta_systolic),
            ta_diastolic: form.ta_diastolic === '' ? null : Number(form.ta_diastolic),
            spo2: form.spo2 === '' ? null : Number(form.spo2),
            response_time: minutesBetween(form.call_time, form.arrival_time) || null,
            week_year: week.year,
            week_number: week.week,
          });
          setBusy(false);
        }}
      />
    </Modal>
  );
}

function FireReportModal({
  week,
  onClose,
  onSaved,
}: {
  week: { year: number; week: number };
  onClose: () => void;
  onSaved: (report: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState(emptyFireReport(week));
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | number) => setForm((p) => ({ ...p, [k]: v }));
  const valid = form.location.trim() && form.officer_name.trim();

  return (
    <Modal title="Raport intervenție stingere" wide onClose={onClose}>
      <SectionTitle n={1} title="Localizare și tip incendiu" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Data evenimentului">
          <input type="date" className={inputCls} value={form.event_date} onChange={(e) => set('event_date', e.target.value)} />
        </Field>
        <Field label="Adresă / locație" required>
          <input className={inputCls} value={form.location} onChange={(e) => set('location', e.target.value)} />
        </Field>
        <Field label="Tip incendiu">
          <select className={inputCls} value={form.fire_type} onChange={(e) => set('fire_type', e.target.value)}>
            {FIRE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </Field>
      </div>

      <SectionTitle n={2} title="Timpi operativi și evoluție" />
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Ora apel">
          <input type="time" className={inputCls} value={form.call_time} onChange={(e) => set('call_time', e.target.value)} />
        </Field>
        <Field label="Ora sosire la loc">
          <input type="time" className={inputCls} value={form.arrival_time} onChange={(e) => set('arrival_time', e.target.value)} />
        </Field>
        <Field label="Ora lichidare">
          <input type="time" className={inputCls} value={form.extinguish_time} onChange={(e) => set('extinguish_time', e.target.value)} />
        </Field>
        <Field label="Timp intervenție (calculat)">
          <input readOnly className={`${inputCls} opacity-70`} placeholder="—" value={minutesBetween(form.arrival_time, form.extinguish_time) || '—'} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Cauză probabilă">
            <input className={inputCls} placeholder="ex. Scurtcircuit electric" value={form.cause} onChange={(e) => set('cause', e.target.value)} />
          </Field>
        </div>
      </div>

      <SectionTitle n={3} title="Forțe, mijloace și bilanț" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Număr autospeciale">
          <input type="number" min={0} className={inputCls} value={form.vehicles_count} onChange={(e) => set('vehicles_count', Number(e.target.value))} />
        </Field>
        <Field label="Număr servanți">
          <input type="number" min={0} className={inputCls} value={form.personnel_count} onChange={(e) => set('personnel_count', Number(e.target.value))} />
        </Field>
        <Field label="Sursă apă">
          <select className={inputCls} value={form.water_source} onChange={(e) => set('water_source', e.target.value)}>
            {WATER_SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field label="Autospecialele folosite">
            <input className={inputCls} value={form.vehicles_used} onChange={(e) => set('vehicles_used', e.target.value)} />
          </Field>
        </div>
        <Field label="Persoane salvate">
          <input type="number" min={0} className={inputCls} value={form.persons_saved} onChange={(e) => set('persons_saved', Number(e.target.value))} />
        </Field>
        <Field label="Victime / decese">
          <input type="number" min={0} className={inputCls} value={form.victim_count} onChange={(e) => set('victim_count', Number(e.target.value))} />
        </Field>
        <Field label="Suprafață afectată">
          <input className={inputCls} placeholder="ex. 120 mp" value={form.area_affected} onChange={(e) => set('area_affected', e.target.value)} />
        </Field>
        <Field label="Nume ofițer / echipaj" required>
          <input className={inputCls} value={form.officer_name} onChange={(e) => set('officer_name', e.target.value)} />
        </Field>
      </div>

      <SectionTitle n={4} title="Descriere tactică" />
      <textarea rows={3} className={inputCls} placeholder="ex. S-a realizat dispozitiv de stingere prin 2 linii de refulare refulând direct pe focar" value={form.intervention} onChange={(e) => set('intervention', e.target.value)} />

      <SubmitButton
        disabled={!valid || busy}
        busy={busy}
        label="Salvează raportul"
        onClick={async () => {
          setBusy(true);
          await onSaved({
            ...form,
            intervention_duration: minutesBetween(form.arrival_time, form.extinguish_time) || null,
            week_year: week.year,
            week_number: week.week,
          });
          setBusy(false);
        }}
      />
    </Modal>
  );
}

const inputCls =
  'w-full rounded-lg border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-red-500';

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:items-center">
      <div className={`w-full rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-2xl'}`}>
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/5 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SectionTitle({ n, title }: { n: number; title: string }) {
  return (
    <h4 className="mb-3 mt-6 border-b border-white/10 pb-2 text-sm font-bold uppercase tracking-wide text-slate-300 first:mt-0">
      {n}. {title}
    </h4>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-slate-400">
        {label} {required && <span className="text-red-400">*</span>}
      </span>
      {children}
    </label>
  );
}

function SubmitButton({ disabled, busy, label, onClick }: { disabled: boolean; busy: boolean; label: string; onClick: () => void }) {
  return (
    <div className="mt-6 flex justify-end gap-3">
      <button
        onClick={onClick}
        disabled={disabled}
        className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-red-600 to-orange-600 px-6 py-2.5 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" />}
        {busy ? 'Se salvează…' : label}
      </button>
    </div>
  );
}
