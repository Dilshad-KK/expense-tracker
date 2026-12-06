'use server';

type ChapterFile = { englishName: string; verses: { id: number; arabic: string; malayalam: string }[] };

export async function getVersesData(verses: { surahId: number, verseId: number }[]) {
  const result = [];
  if (!Array.isArray(verses) || verses.length > 6236 || verses.some(verse =>
    !verse || !Number.isInteger(verse.surahId) || verse.surahId < 1 || verse.surahId > 114 ||
    !Number.isInteger(verse.verseId) || verse.verseId < 1 || verse.verseId > 286
  )) {
    throw new Error('Invalid verse references');
  }
  
  // Group by surah to avoid reading the same file multiple times
  const grouped = verses.reduce((acc, curr) => {
    if (!acc[curr.surahId]) acc[curr.surahId] = [];
    acc[curr.surahId].push(curr.verseId);
    return acc;
  }, {} as Record<number, number[]>);

  for (const [surahId, verseIds] of Object.entries(grouped)) {
    try {
      // Bundle these files with the server action instead of depending on runtime file tracing.
      const { default: data } = await import(`../../../data/quran/${surahId}.json`) as { default: ChapterFile };
      const indexed = new Map(data.verses.map(verse => [verse.id, verse]));
      for (const verseId of verseIds) {
        const verse = indexed.get(verseId);
        if (verse) {
          result.push({ surahId: Number(surahId), surahName: data.englishName, verseId,
            arabic: verse.arabic, malayalam: verse.malayalam });
        }
      }
    } catch (error) {
      // A missing chapter must not prevent other saved verses from loading.
      console.error(`Could not load Quran chapter ${surahId}`, error);
    }
  }

  return result;
}
