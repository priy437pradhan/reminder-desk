/** Dates are plain YYYY-MM-DD strings, so they never shift with the server's time zone. */
const zone = process.env.APP_TIMEZONE || 'Asia/Kolkata';

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: zone }).format(new Date());

const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const text = (d: Date) => d.toISOString().slice(0, 10);

export const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(utc(value).getTime()) && text(utc(value)) === value;

export const addDays = (date: string, days: number) => {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return text(d);
};

export const daysBetween = (from: string, to: string) => Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

/** Moves a date on by whole months, keeping the wanted day (31 becomes 28 or 30 in shorter months). */
export const addMonths = (date: string, months: number, wantedDay: number) => {
  const d = utc(date);
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(wantedDay, last));
  return text(d);
};

export const niceDate = (date: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(utc(date));

export const niceTime = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
