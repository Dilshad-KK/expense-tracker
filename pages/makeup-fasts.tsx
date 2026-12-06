import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  FASTS_KEY, PROFILES, localDate, readFasts, setDay, totals,
  type Fasts, type Ledger, type Profile,
} from '@/lib/makeupFasts';

const card = 'rounded-3xl border border-base-content/10 bg-base-200 p-4 sm:p-6';
const field = 'input input-bordered w-full min-w-0 bg-base-100';

export default function MakeupFastsPage() {
  const [profile, setProfile] = useState<Profile>('Dilshad');
  const [data, setData] = useState<Fasts | null>(null);
  const [missed, setMissed] = useState('');
  const [today, setToday] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const now = localDate();
    setToday(now);
    setDate(now);
    const refreshDay = () => setToday(localDate());
    const refresh = () => {
      try {
        const selected = localStorage.getItem('userIdentity') === 'Shifa Dilshad' ? 'Shifa Dilshad' : 'Dilshad';
        const stored = readFasts(localStorage.getItem(FASTS_KEY));
        setProfile(selected);
        setData(stored);
        setMissed(stored[selected].missed?.toString() ?? '');
      } catch {
        setError('Could not open this browser’s saved fasting log.');
      }
    };
    refresh();
    window.addEventListener('focus', refreshDay);
    return () => window.removeEventListener('focus', refreshDay);
  }, []);

  function save(update: (ledger: Ledger) => Ledger, message: string) {
    try {
      const latest = readFasts(localStorage.getItem(FASTS_KEY));
      const next = { ...latest, [profile]: update(latest[profile]) };
      localStorage.setItem(FASTS_KEY, JSON.stringify(next));
      setData(next);
      setStatus(message);
      setError('');
    } catch (err) {
      setStatus('');
      setError(err instanceof Error && err.message === 'Choose today or an earlier date.'
        ? err.message : 'Could not save to this browser. Check that browser storage is enabled.');
    }
  }

  function switchProfile(next: Profile) {
    setProfile(next);
    setMissed(data?.[next].missed?.toString() ?? '');
    setDate(localDate());
    setStatus('');
    setError('');
  }

  const ledger = data?.[profile];
  const balance = ledger ? totals(ledger) : null;
  const selectedStatus = ledger?.days[date];
  const history = ledger
    ? Object.entries(ledger.days).sort(([a], [b]) => b.localeCompare(a))
    : [];

  return (
    <main className="min-h-dvh bg-base-100 text-base-content">
      <Head>
        <title>Makeup fasts | Expense Tracker</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <div className="page-frame mx-auto max-w-xl space-y-4 pb-28 pt-5">
        <Link href="/" className="btn btn-ghost btn-sm">← Home</Link>
        <header>
          <h1 className="text-2xl font-bold">Makeup fasts</h1>
          <p className="mt-1 text-sm opacity-75">Track missed Ramadan fasts and mark them complete when you finish.</p>
        </header>

        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        {!data && !error && <p role="status">Loading fasting log…</p>}

        {ledger && balance && (
          <>
            <fieldset className={card}>
              <label htmlFor="fast-profile" className="mb-2 block text-sm font-semibold">Profile</label>
              <select id="fast-profile" className="select select-bordered w-full bg-base-100" value={profile}
                onChange={event => switchProfile(event.currentTarget.value as Profile)}>
                {PROFILES.map(name => <option key={name}>{name}</option>)}
              </select>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                {([['Remaining', balance.remaining ?? '–'], ['Completed', balance.completed], ['In progress', balance.inProgress]] as const).map(([label, count]) => (
                  <div key={label} className="rounded-xl bg-base-100 px-1 py-3">
                    <dt className="text-xs">{label}</dt>
                    <dd className="mt-1 text-xl font-bold">{count}</dd>
                  </div>
                ))}
              </dl>
            </fieldset>

            <form className={card} onSubmit={event => {
              event.preventDefault();
              const count = Number(missed);
              if (missed === '' || !Number.isSafeInteger(count) || count < 0) {
                setError('Enter a whole number of missed fasts.');
                return;
              }
              save(current => ({ ...current, missed: count }), 'Missed fasts saved.');
            }}>
              <label htmlFor="missed-fasts" className="mb-2 block text-sm font-semibold">Total missed fasts</label>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <input id="missed-fasts" className={field} type="number" inputMode="numeric" min={0} step={1}
                  required value={missed} onChange={event => setMissed(event.currentTarget.value)} />
                <button type="submit" className="btn btn-primary">Save total</button>
              </div>
              <p className="mt-2 text-xs opacity-75">Enter the original total, not what’s left. Only completed fasts reduce it.</p>
            </form>

            <section className={card} aria-labelledby="log-fast">
              <h2 id="log-fast" className="mb-2 font-semibold">Log a fast</h2>
              <label htmlFor="fast-date" className="mb-1 block text-sm">Date</label>
              <input id="fast-date" type="date" className={field} max={today} value={date}
                onChange={event => setDate(event.currentTarget.value)} />
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn btn-outline"
                  disabled={!date || selectedStatus !== undefined}
                  onClick={() => save(current => setDay(current, date, 'in-progress'), 'Fast marked in progress.')}>
                  Start fast
                </button>
                <button type="button" className="btn btn-primary"
                  disabled={!date || selectedStatus === 'completed'}
                  onClick={() => save(current => setDay(current, date, 'completed'), 'Fast marked complete.')}>
                  Mark complete
                </button>
              </div>
              <p role="status" className="mt-2 text-sm">{status}</p>
            </section>

            <section className={card} aria-labelledby="fast-history">
              <h2 id="fast-history" className="font-semibold">Fasting history</h2>
              {history.length === 0 ? <p className="mt-2 text-sm opacity-75">No fasts logged yet.</p> : (
                <ul className="divide-y divide-base-content/10">
                  {history.map(([day, entry]) => (
                    <li key={day} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <time dateTime={day} className="block text-sm font-medium">
                          {new Date(day + 'T00:00:00Z').toLocaleDateString(undefined,
                            { dateStyle: 'medium', timeZone: 'UTC' })}
                        </time>
                        <span className="text-xs opacity-75">{entry === 'completed' ? 'Completed' : 'In progress'}</span>
                      </div>
                      <button type="button" className="btn btn-ghost btn-sm" aria-label={`Undo fast on ${day}`}
                        onClick={() => { setDate(day); save(current => setDay(current, day, null), 'Entry removed.'); }}>
                        Undo
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <p className="px-1 text-xs opacity-75">Stored in this browser only. The two profiles have separate counts, but this is not a separate login. Clearing site data removes the log.</p>
          </>
        )}
      </div>
    </main>
  );
}
