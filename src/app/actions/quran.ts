'use server';

import fs from 'fs';
import path from 'path';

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
    const filePath = path.join(process.cwd(), 'data', 'quran', `${surahId}.json`);
    if (fs.existsSync(filePath)) {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      for (const verseId of verseIds) {
        const verseData = data.verses.find((v: any) => v.id === verseId);
        if (verseData) {
          result.push({
            surahId: parseInt(surahId),
            surahName: data.englishName,
            verseId,
            arabic: verseData.arabic,
            malayalam: verseData.malayalam
          });
        }
      }
    }
  }

  return result;
}
