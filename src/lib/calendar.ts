export const YEAR = 2026;
export type DayState = 'locked' | 'today' | 'missed' | 'opened';
export type Calendar = { serverNow: string; localDate: string; days: { day: number; state: DayState }[] };
export function limaDate(now: Date) {
  return new Intl.DateTimeFormat('en-CA', {timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
export function dayState(day: number, now: Date, opened: readonly number[]): DayState {
  if (opened.includes(day)) return 'opened';
  const today = limaDate(now), target = `2026-12-${String(day).padStart(2,'0')}`;
  const release = Date.parse(`${target}T22:00:00-05:00`);
  return today === target && now.getTime() >= release ? 'today' : today > target ? 'missed' : 'locked';
}
export function nextSurprise(nowMs: number): number | null {
  for(let day=1;day<=25;day++) {
    const target=Date.parse(`2026-12-${String(day).padStart(2,'0')}T22:00:00-05:00`);
    if(target>nowMs) return target;
  }
  return null;
}
export function countdown(target: number, now: number) {
  const seconds=Math.max(0,Math.floor((target-now)/1000));
  return {days:Math.floor(seconds/86400),hours:Math.floor(seconds/3600)%24,minutes:Math.floor(seconds/60)%60,seconds:seconds%60};
}
export const messages = {future:'Las cosas más bonitas merecen su momento. Este regalo todavía está soñando contigo. ♡',missed:'Este regalo guardó su magia para su día. Todavía nos esperan otros momentos bonitos. ♡',preparing:'Tu regalo está recibiendo sus últimos detalles, con todo mi amor. Vuelve un poquito más tarde. ♡',locked:'Este recuerdo aún no se ha abierto. ♡'};
