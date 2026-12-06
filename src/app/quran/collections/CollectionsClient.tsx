'use client';

import QuranBackButton from '@/components/quran/QuranBackButton';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { useQuran } from '../QuranContext';
import { getVersesData } from '@/src/app/actions/quran';

type SurahSummary = { id: number; name?: string; englishName: string; versesCount: number };
type VerseDetails = Awaited<ReturnType<typeof getVersesData>>[number];
const verseKey = (surahId: number, verseId: number) => `${surahId}:${verseId}`;

export default function CollectionsClient({ allSurahs }: { allSurahs: SurahSummary[] }) {
  const { savedVerses, removeSavedVerse, arabicFont, arabicFontSize, translationFontSize, playVerse } = useQuran();
  const [verseData, setVerseData] = useState<VerseDetails[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const references = savedVerses.map(({ surahId, verseId }) => ({ surahId, verseId }));
    async function loadData() {
      try {
        const data = references.length ? await getVersesData(references) : [];
        if (!cancelled) setVerseData(data);
      } catch {
        // A bookmark is still usable when its text cannot be fetched.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => { cancelled = true; };
  }, [savedVerses]);

  const details = new Map(verseData.map(verse => [verseKey(verse.surahId, verse.verseId), verse]));
  const surahs = new Map(allSurahs.map(surah => [surah.id, surah]));
  const bookmarks = [...savedVerses].sort((a, b) => b.timestamp - a.timestamp).map(bookmark => {
    const { surahId, verseId } = bookmark;
    const text = details.get(verseKey(surahId, verseId));
    const surah = surahs.get(surahId);
    return { ...bookmark, surahName: text?.surahName ?? surah?.name ?? surah?.englishName ?? 'Surah',
      versesCount: surah?.versesCount ?? verseId, arabic: text?.arabic, malayalam: text?.malayalam };
  });

  return (
    <div className="w-full min-h-[100dvh] flex flex-col bg-[var(--q-bg)] text-[var(--q-text)]">
      {/* Header */}
      <header className="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-3 px-4 py-3 sticky top-0 bg-[var(--q-bg)]/95 backdrop-blur-md z-40 border-b border-[var(--q-border)]">
        <QuranBackButton />
        <h1 className="min-w-0 text-center text-lg font-bold text-[var(--q-text)] tracking-wide flex items-center gap-2">
          <Bookmark className="w-5 h-5 text-[var(--q-accent-bold)]" /> My Collection
        </h1>
        <div className="w-11" aria-hidden="true"></div> {/* Spacer */}
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-6 pb-32">
        <div className="max-w-3xl mx-auto space-y-6">
          {loading && bookmarks.length === 0 ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="text-center py-20 flex flex-col items-center justify-center opacity-70">
              <Bookmark className="w-16 h-16 mb-4 text-[var(--q-accent)]" strokeWidth={1} />
              <h2 className="text-xl font-bold mb-2">No bookmarks saved yet</h2>
              <p className="text-sm">Read the Quran and tap the bookmark icon on any verse to keep it in this saved collection.</p>
              <Link href="/quran" className="mt-8 bg-[var(--q-accent-bold)] hover:bg-indigo-700 text-[var(--q-text)] font-bold py-2 px-6 rounded-full transition-colors">
                Read Quran
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {bookmarks.map(verse => (
                <div key={`${verse.surahId}-${verse.verseId}`} className="bg-gradient-to-br from-[var(--q-card)] to-[var(--q-bg)] rounded-3xl p-5 shadow-lg border border-[var(--q-border)] relative group">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/quran/${verse.surahId}${verse.source === 'mushaf' ? '?view=mushaf' : ''}#verse-${verse.verseId}`} className="bg-[var(--q-border)] hover:bg-white/20 transition-colors px-3 py-1.5 rounded-full text-xs font-bold text-[var(--q-accent)] flex items-center gap-2">
                      {verse.surahName} {verse.surahId}:{verse.verseId}
                    </Link>
                    <div className="flex gap-2">
                      <button 
                        aria-label={`Play ayah ${verse.surahId}:${verse.verseId}`}
                        onClick={() => playVerse(verse.surahId, verse.verseId, verse.versesCount)}
                        className="p-2 text-[var(--q-accent)] hover:text-[var(--q-text)] hover:bg-[var(--q-accent-bold)] rounded-full transition-colors"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      <button 
                        aria-label={`Remove bookmark for ayah ${verse.surahId}:${verse.verseId}`}
                        type="button"
                        onClick={() => removeSavedVerse(verse.surahId, verse.verseId)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-[var(--q-text)] hover:bg-[var(--q-card-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--q-accent)]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                      </button>
                    </div>
                  </div>
                  
                  {verse.arabic ? <>
                  <div className="text-right mb-4">
                    <p 
                      className="leading-loose font-arabic text-[var(--q-text)]" 
                      style={{ 
                        fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif',
                        lineHeight: '2',
                        fontSize: `${Math.min(arabicFontSize, 32)}px`
                      }}
                      dir="rtl"
                    >
                      {verse.arabic}
                    </p>
                  </div>
                  
                  {verse.malayalam && (verse.source === 'translation' ? (
                    <p className="font-medium leading-relaxed text-[var(--q-text-muted)]" style={{ fontSize: `${Math.min(translationFontSize, 18)}px` }}>
                      {verse.malayalam}
                    </p>
                  ) : !verse.source ? (
                    <details className="text-[var(--q-text-muted)]">
                      <summary className="cursor-pointer text-sm">Show translation</summary>
                      <p className="mt-2 leading-relaxed" style={{ fontSize: `${Math.min(translationFontSize, 18)}px` }}>{verse.malayalam}</p>
                    </details>
                  ) : null)}
                  </> : <p className="text-sm text-[var(--q-text-muted)]">{loading ? 'Loading verse text…' : 'Open the bookmark to read the verse.'}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

    </div>
  );
}
