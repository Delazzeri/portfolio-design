export type DayPhase = "dawn" | "day" | "dusk" | "night";

/** Fase do dia pela hora local (0–23). */
export function phaseForHour(hour: number): DayPhase {
  if (hour >= 6 && hour < 8) return "dawn";
  if (hour >= 8 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  dawn: "amanhecer",
  day: "dia",
  dusk: "fim de tarde",
  night: "noite",
};
