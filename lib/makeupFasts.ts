export const FASTS_KEY = 'makeupFasts.v1';
export const PROFILES = ['Dilshad', 'Shifa Dilshad'] as const;

export type Profile = typeof PROFILES[number];
export type FastStatus = 'in-progress' | 'completed';
export type Ledger = { missed: number | null; days: Record<string, FastStatus> };
export type Fasts = Record<Profile, Ledger>;

export function localDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
}

export function validDate(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + 'T00:00:00Z');
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}

export function readFasts(raw: string | null): Fasts {
  const data = raw ? JSON.parse(raw) : {};
  const read = (profile: Profile): Ledger => {
    const value = data?.[profile];
    const days: Ledger['days'] = {};
    for (const [day, status] of Object.entries(value?.days ?? {})) {
      if (validDate(day) && (status === 'in-progress' || status === 'completed')) days[day] = status;
    }
    return {
      missed: Number.isSafeInteger(value?.missed) && value.missed >= 0 ? value.missed : null,
      days,
    };
  };
  return { Dilshad: read('Dilshad'), 'Shifa Dilshad': read('Shifa Dilshad') };
}

export function totals(ledger: Ledger) {
  const days = Object.values(ledger.days);
  const completed = days.filter(day => day === 'completed').length;
  return {
    completed,
    inProgress: days.filter(day => day === 'in-progress').length,
    remaining: ledger.missed === null ? null : Math.max(0, ledger.missed - completed),
  };
}

export function setDay(ledger: Ledger, day: string, next: FastStatus | null, today = localDate()): Ledger {
  if (!validDate(day) || day > today) throw new Error('Choose today or an earlier date.');
  if (next === 'in-progress' && ledger.days[day] === 'completed') return ledger;
  const days = { ...ledger.days };
  if (next === null) delete days[day];
  else days[day] = next;
  return { ...ledger, days };
}
