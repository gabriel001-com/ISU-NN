/*
# Add identified-conditions checklist to medical forms

1. Purpose
Adds a list of checkable conditions (afecțiuni) to the triage section of the
"Fișă intervenție SMURD": hypothermia, hyperthermia, dehydration, burns,
intoxication, smoke inhalation, traumatic shock, hemorrhage, suspected
fracture, cranial/thoracic/abdominal trauma, dislocation, sprain, seizures,
loss of consciousness, breathing difficulty, chest pain, allergic reaction,
cardiac arrest, drowning, electrocution, animal bite, other conditions.

2. Modified Tables
- `medical_forms`: new column `conditions` (text array, nullable) storing the
  ticked conditions. No existing data is modified.

3. Security
- No policy or grant changes; existing table-level grants cover new columns.
*/

ALTER TABLE public.medical_forms
  ADD COLUMN IF NOT EXISTS conditions text[];
