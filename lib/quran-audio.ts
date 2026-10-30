// Hafs murattal recordings from https://www.mp3quran.net/api/v3/reciters?language=eng
const fullSurahDirectories: Record<string, string> = {
  Alafasy_128kbps: 'mishary-alafasy/r1',
  Abdul_Basit_Murattal_192kbps: 'abdulbasit-abdulsamad/r3',
  Husary_128kbps: 'mahmoud-husary/r1',
  Minshawy_Murattal_128kbps: 'muhammad-minshawi/r1',
};

export function getFullSurahAudioUrl(surahId: number, reciter: string) {
  const directory = fullSurahDirectories[reciter] ?? fullSurahDirectories.Alafasy_128kbps;
  return `https://cdn.mp3quran.net/audio/${directory}/${String(surahId).padStart(3, '0')}.mp3`;
}
