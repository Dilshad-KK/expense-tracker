const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Load the server action without requiring a running Next.js server.
function loadTypeScript(filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(require, module, module.exports);
  return module.exports;
}

const { getVersesData } = loadTypeScript('src/app/actions/quran.ts');
const { getFullSurahAudioUrl } = loadTypeScript('lib/quran-audio.ts');

test('bookmarks resolve the correct verses across surahs', async () => {
  const data = await getVersesData([{ surahId: 114, verseId: 6 }, { surahId: 1, verseId: 1 }]);
  assert.equal(data.length, 2);
  for (const entry of data) {
    const surah = JSON.parse(fs.readFileSync(`data/quran/${entry.surahId}.json`, 'utf8'));
    assert.equal(entry.arabic, surah.verses.find(verse => verse.id === entry.verseId).arabic);
    assert.equal(entry.surahName, surah.englishName);
  }
});

test('invalid bookmark references cannot reach filesystem lookup', async () => {
  for (const input of [null, [null], [{ surahId: '../index', verseId: 1 }],
    [{ surahId: 115, verseId: 1 }], [{ surahId: 1, verseId: -1 }]]) {
    await assert.rejects(() => getVersesData(input), /Invalid verse references/);
  }
});

test('missing verses are omitted and empty collections load', async () => {
  assert.deepEqual(await getVersesData([]), []);
  assert.deepEqual(await getVersesData([{ surahId: 114, verseId: 286 }]), []);
});

test('each selectable reciter resolves to a distinct full-surah recording', () => {
  const reciters = ['Alafasy_128kbps', 'Abdul_Basit_Murattal_192kbps', 'Husary_128kbps', 'Minshawy_Murattal_128kbps'];
  const urls = reciters.map(reciter => getFullSurahAudioUrl(1, reciter));
  assert.equal(new Set(urls).size, 4);
  for (const url of urls) assert.match(url, /^https:\/\/cdn\.mp3quran\.net\/audio\/.+\/001\.mp3$/);
  assert.equal(getFullSurahAudioUrl(114, 'unknown'), getFullSurahAudioUrl(114, reciters[0]));
});
