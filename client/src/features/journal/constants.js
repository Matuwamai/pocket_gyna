export const FLOW = { NONE: "None", LIGHT: "Light", MEDIUM: "Medium", HEAVY: "Heavy", UNKNOWN: "Not sure" };
export const SYMPTOM_LABELS = {
  CRAMPS: "Cramps", PELVIC_PAIN: "Pelvic pain", BACK_PAIN: "Back pain", FATIGUE: "Tiredness", HEADACHE: "Headache",
  BLOATING: "Bloating", NAUSEA: "Nausea", PAINFUL_BOWEL_MOVEMENT: "Pain with bowel movements",
  PAINFUL_URINATION: "Pain when passing urine", OTHER: "Other", NONE: "No symptoms",
};
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const fmtDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
