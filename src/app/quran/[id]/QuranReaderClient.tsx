'use client';

import QuranBackButton from '@/components/quran/QuranBackButton';
import { useState, useRef, useEffect, useMemo, useLayoutEffect, useCallback } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { Play, Pause, Download, AlertTriangle, Bookmark } from 'lucide-react';
import { motion } from 'framer-motion';
import { getFullSurahAudioUrl } from '@/lib/quran-audio';
import { useQuran } from '../QuranContext';
import { surahNamesArabic } from '@/data/quran/arabicNames';
import { resetQuranScroll } from '@/lib/quran-scroll';

interface Verse {
  id: number;
  arabic: string;
  malayalam: string;
}

interface SurahData {
  id: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  verses: Verse[];
}

type ReadingMode = 'translation' | 'quran' | 'audio';

const toArabicNumeral = (n: number) => n.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d as any]);

export default function QuranReaderClient({ surah, allSurahs = [], initialMode = 'translation' }: { surah: SurahData, allSurahs?: any[], initialMode?: 'translation' | 'quran' }) {
  const {
    arabicFontSize,
    setArabicFontSize,
    translationFontSize,
    reciter,
    playbackSpeed,
    setPlaybackSpeed,
    arabicFont,
    mushafViewMode,
    showWordByWord,
    setLastRead,
    toggleSavedVerse,
    isVerseSaved,
    audioRef,
    isPlaying,
    setIsPlaying,
    activeSurahId,
    activeVerseId,
    setActiveVerseId,
    isContinuousPlay,
    setIsContinuousPlay,
    loopsRemaining,
    setLoopsRemaining,
    verseLoopConfig,
    playVerse,
    playFullSurah,
    pauseAudio,
    resumeAudio,
    stopAudio,
    setLoopCount
  } = useQuran();

  const [readingMode, setReadingMode] = useState<ReadingMode>(initialMode);
  const [revealedVerses, setRevealedVerses] = useState<Set<number>>(new Set());
  
  const [showLoopMenuFor, setShowLoopMenuFor] = useState<number | null>(null);
  const [actionVerseId, setActionVerseId] = useState<number | null>(null);
  const [showAyahMeaning, setShowAyahMeaning] = useState(false);
  const ayahActionsRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ayahActionsRef.current;
    if (actionVerseId !== null && dialog && !dialog.open) dialog.showModal();
  }, [actionVerseId]);

  const closeAyahActions = () => {
    ayahActionsRef.current?.close();
    setActionVerseId(null);
    setShowAyahMeaning(false);
  };

  // Audio Mode States
  const [toastMessage, setToastMessage] = useState<string | null>(null);


  const handleDownload = (surahId: number, surahName: string) => {
    setToastMessage(`Starting download for ${surahName}...`);
    
    try {
      const url = getFullSurahAudioUrl(surahId, reciter);
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.download = `${surahName}.mp3`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      setToastMessage(`Failed to download ${surahName}. Please try again.`);
    } finally {
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const togglePlay = (surahId: number) => {
    if (activeSurahId === surahId && activeVerseId === null) {
      if (isPlaying) pauseAudio();
      else {
        if (audioRef.current) {
          resumeAudio();
        }
      }
    } else {
      playFullSurah(surahId);
    }
  };

  const [visibleVerseId, setVisibleVerseId] = useState(1);
  const readerScrollRef = useRef<HTMLElement>(null);
  const viewKey = readingMode === 'quran' ? `quran:${mushafViewMode}` : readingMode;
  const previousView = useRef<string | null>(null);

  useLayoutEffect(() => {
    const isEntry = previousView.current === null;
    previousView.current = viewKey;
    if (isEntry && /^#verse-\d+$/.test(window.location.hash)) return;
    resetQuranScroll(readerScrollRef.current);
  }, [viewKey]);

  useEffect(() => {
    const scrollToHash = () => {
      const match = window.location.hash.match(/^#verse-(\d+)$/);
      if (!match) return;
      const verseId = Number(match[1]);
      if (surah.verses.some(verse => verse.id === verseId)) {
        setVisibleVerseId(verseId);
        document.getElementById(`verse-${verseId}`)?.scrollIntoView({ block: 'center' });
      }
    };
    const frame = requestAnimationFrame(scrollToHash);
    window.addEventListener('hashchange', scrollToHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', scrollToHash);
    };
  }, [surah.id]);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setVisibleVerseId(Number(visible[0].target.id.replace('verse-', '')));
    }, { rootMargin: '-20% 0px -40% 0px', threshold: 0 });
    document.querySelectorAll('[id^="verse-"]').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [surah.id, readingMode, mushafViewMode]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setLastRead({
        surahId: surah.id,
        surahName: surah.englishName,
        surahNameArabic: surah.name,
        verseId: visibleVerseId
      });
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [surah, visibleVerseId, setLastRead]);

  const toggleReveal = (verseId: number) => {
    setRevealedVerses((prev) => {
      const next = new Set(prev);
      if (next.has(verseId)) next.delete(verseId);
      else next.add(verseId);
      return next;
    });
  };

  const togglePlayPause = () => {
    if (isPlaying) {
      pauseAudio();
    } else {
      if (activeSurahId !== surah.id) {
        playVerse(surah.id, 1, surah.verses.length, isContinuousPlay);
      } else {
        if (audioRef.current) {
          resumeAudio();
        }
      }
    }
  };

  const handlePlayAudioClicked = (verseId: number) => {
    if (activeVerseId === verseId && activeSurahId === surah.id) {
      togglePlayPause();
    } else {
      playVerse(surah.id, verseId, surah.verses.length, false);
    }
  };


  const handleSetLoopCount = (verseId: number, count: number) => {
    setLoopCount(verseId, count);
    setShowLoopMenuFor(null);
    if (activeVerseId === verseId && activeSurahId === surah.id) {
        setLoopsRemaining(count);
    }
  };

  // Follow playback changes, without jumping on entry if audio is already playing.
  const playbackKey = `${activeSurahId}:${activeVerseId}:${isPlaying}`;
  const previousPlaybackKey = useRef(playbackKey);
  useEffect(() => {
    if (previousPlaybackKey.current === playbackKey) return;
    previousPlaybackKey.current = playbackKey;
    if (isPlaying && activeVerseId !== null && activeSurahId === surah.id) {
      const timeout = setTimeout(() => {
        if (ayahActionsRef.current?.open) return;
        const el = document.getElementById(`verse-${activeVerseId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [activeVerseId, activeSurahId, isPlaying, playbackKey, surah.id]);
  
  const isMushafMode = readingMode === 'quran';
  const isAudioMode = readingMode === 'audio';

  // Group verses by page
  const pages = useMemo(() => {
    const groups: { [key: number]: any[] } = {};
    surah.verses.forEach(v => {
      // @ts-ignore
      const p = v.page || 0;
      if (!groups[p]) groups[p] = [];
      groups[p].push(v);
    });
    
    return Object.keys(groups).map(Number).sort((a, b) => a - b).map(p => ({
      page: p,
      verses: groups[p]
    }));
  }, [isMushafMode, surah.verses]);

  const [currentPage, setCurrentPage] = useState<number>(0); // index into pages array

  // Reference to the scrollable mushaf container
  const mushafScrollRef = useRef<HTMLDivElement>(null);
  const fontSizeRef = useRef(arabicFontSize);
  const pinchingRef = useRef(false);
  const holdRef = useRef<{ id: number; verseId: number; x: number; y: number; startedAt: number } | null>(null);

  useLayoutEffect(() => { fontSizeRef.current = arabicFontSize; }, [arabicFontSize]);

  const cancelVerseHold = useCallback(() => {
    holdRef.current = null;
  }, []);

  const startVerseHold = (event: ReactPointerEvent<HTMLElement>, verseId: number) => {
    if (!event.isPrimary || event.button !== 0 || pinchingRef.current) return;
    if (event.pointerType === 'touch') event.preventDefault();
    holdRef.current = {
      id: event.pointerId, verseId, x: event.clientX, y: event.clientY, startedAt: event.timeStamp,
    };
  };

  const finishVerseHold = (event: ReactPointerEvent<HTMLElement>) => {
    const hold = holdRef.current;
    if (!hold || hold.id !== event.pointerId) return;
    cancelVerseHold();
    if (pinchingRef.current || event.timeStamp - hold.startedAt < 500 ||
        Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 10) return;
    // Haptics are optional; always open the menu, including on iPhone web.
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      try { navigator.vibrate?.(18); } catch { /* Haptics may be disabled by the browser. */ }
    }
    // Open after release so the same touch cannot hit a dialog action.
    setActionVerseId(hold.verseId);
  };

  const trackVerseHold = (event: ReactPointerEvent<HTMLElement>) => {
    const hold = holdRef.current;
    if (hold && hold.id === event.pointerId &&
        Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 10) cancelVerseHold();
  };

  useEffect(() => {
    const surface = mushafScrollRef.current;
    if (!isMushafMode || !surface) return;
    const distance = (touches: TouchList) =>
      Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    let pinch: { distance: number; startSize: number; size: number } | null = null;

    const startPinch = (event: TouchEvent) => {
      if (event.touches.length < 2) return;
      cancelVerseHold();
      pinchingRef.current = true;
      const separation = distance(event.touches);
      if (event.touches.length === 2 && !pinch && separation > 0) {
        const size = fontSizeRef.current;
        pinch = { distance: separation, startSize: size, size };
      }
    };

    const movePinch = (event: TouchEvent) => {
      if (!pinchingRef.current || event.touches.length < 2) return;
      if (event.cancelable) event.preventDefault();
      if (!pinch || event.touches.length !== 2) return;
      pinch.size = Math.min(64, Math.max(20, Math.round(pinch.startSize * distance(event.touches) / pinch.distance)));
      surface.style.setProperty('--mushaf-font-size', `${pinch.size}px`);
    };

    const endPinch = (event: TouchEvent) => {
      if (pinch && (event.touches.length < 2 || event.type === 'touchcancel')) {
        const size = event.type === 'touchcancel' ? pinch.startSize : pinch.size;
        pinch = null;
        surface.style.setProperty('--mushaf-font-size', `${size}px`);
        fontSizeRef.current = size;
        setArabicFontSize(size);
      }
      if (event.touches.length === 0) pinchingRef.current = false;
    };

    surface.addEventListener('touchstart', startPinch, { passive: true });
    surface.addEventListener('touchmove', movePinch, { passive: false });
    surface.addEventListener('touchend', endPinch);
    surface.addEventListener('touchcancel', endPinch);
    return () => {
      cancelVerseHold();
      pinchingRef.current = false;
      surface.removeEventListener('touchstart', startPinch);
      surface.removeEventListener('touchmove', movePinch);
      surface.removeEventListener('touchend', endPinch);
      surface.removeEventListener('touchcancel', endPinch);
    };
  }, [isMushafMode, setArabicFontSize, cancelVerseHold]);

  // Scroll to a page by index
  const goToPageIndex = (index: number) => {
    const pageData = pages[index];
    if (pageData && mushafScrollRef.current) {
      const container = mushafScrollRef.current;
      const el = document.getElementById(`mushaf-page-${pageData.page}`);
      if (el) {
        // scrollIntoView is buggy on iOS Safari in snap containers, use container.scrollTo instead
        container.scrollTo({
          left: -index * container.clientWidth,
          behavior: 'instant'
        });
      }
    }
  };

  const goToPage = (pageNumber: number) => {
    const index = pages.findIndex(p => p.page === pageNumber);
    if (index !== -1) goToPageIndex(index);
  };

  // Keep currentPage in sync as the user scrolls/swipes
  useEffect(() => {
    const container = mushafScrollRef.current;
    if (!isMushafMode || !container || mushafViewMode !== 'swipable') return;

    let ticking = false;
    let pageWidth = container.clientWidth;
    let pageIndex = Math.round(Math.abs(container.scrollLeft) / (pageWidth || 1));
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (pageWidth > 0 && pageWidth === container.clientWidth) {
            const index = Math.round(Math.abs(container.scrollLeft) / pageWidth);
            const clamped = Math.max(0, Math.min(index, pages.length - 1));
            pageIndex = clamped;
            setCurrentPage(prev => prev !== clamped ? clamped : prev);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      if (container.clientWidth !== pageWidth) {
        pageWidth = container.clientWidth;
        container.scrollTo({ left: -pageIndex * pageWidth, behavior: 'instant' });
      }
    });
    resizeObserver.observe(container);
    onScroll();
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      resizeObserver.disconnect();
      container.removeEventListener('scroll', onScroll);
    };
  }, [isMushafMode, mushafViewMode, pages.length]);

  const handleNextPage = () => {
    const next = Math.min(currentPage + 1, pages.length - 1);
    if (next !== currentPage) {
      setCurrentPage(next);
      goToPageIndex(next);
    }
  };

  const handlePrevPage = () => {
    const prevIdx = Math.max(0, currentPage - 1);
    if (prevIdx !== currentPage) {
      setCurrentPage(prevIdx);
      goToPageIndex(prevIdx);
    }
  };

  return (
    <div className={`w-full h-full overflow-hidden flex flex-col relative transition-colors duration-500 bg-[var(--q-bg)]`}>
      
      {/* Top Navbar */}
      <header className={`shrink-0 z-40 transition-colors duration-500 shadow-sm bg-[var(--q-bg)]/90 backdrop-blur-md border-b border-[var(--q-border)]`}>
        <div className="max-w-md md:max-w-xl mx-auto px-4 py-3 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-3">
          <QuranBackButton />
          <div className="min-w-0 flex flex-col items-center gap-1 text-center">
            <span className="font-arabic text-2xl leading-normal text-[var(--q-text)]">{surahNamesArabic[surah.id]}</span>
            <span className="max-w-full truncate text-xs font-semibold text-[var(--q-text-muted)]">{surah.englishName}</span>
          </div>
          <div className="w-11" aria-hidden="true" />
        </div>
        
        {/* Mode Selector */}
        <div className="max-w-md md:max-w-xl mx-auto px-4 pb-3">
          <div className={`flex p-1 rounded-full bg-[var(--q-card)]/50 border border-[var(--q-border)] shadow-inner`}>
            {[
              { id: 'translation', label: 'Translation' },
              { id: 'quran', label: 'Mushaf' },
              { id: 'tasks', label: 'Tasks', isLink: true, href: `/quran/${surah.id}/tasks` }
            ].map((mode) => (
              mode.isLink ? (
                <Link
                  key={mode.id}
                  href={mode.href!}
                  scroll={false}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all duration-300 text-center text-[var(--q-accent)]/60 hover:text-[var(--q-text)] block flex items-center justify-center`}
                >
                  {mode.label}
                </Link>
              ) : (
                <button
                  key={mode.id}
                  onClick={() => {
                    const nextMode = mode.id as ReadingMode;
                    if (nextMode === readingMode) resetQuranScroll(readerScrollRef.current);
                    setCurrentPage(0);
                    setVisibleVerseId(1);
                    setReadingMode(nextMode);
                  }}
                  aria-pressed={readingMode === mode.id}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all duration-300 ${
                    readingMode === mode.id
                      ? 'bg-[var(--q-card)] text-[var(--q-text)] shadow-sm border border-[var(--q-border)]'
                      : 'text-[var(--q-text-muted)] hover:text-[var(--q-text)]'
                  }`}
                >
                  {mode.label}
                </button>
              )
            ))}
          </div>
        </div>

      </header>

      {/* Main Content */}
      <main ref={readerScrollRef} className={`flex-1 min-h-0 flex flex-col w-full relative ${isMushafMode && mushafViewMode === 'swipable' ? 'overflow-hidden' : 'overflow-y-auto px-4 py-4 pb-6'}`}>
        <div className={`max-w-7xl w-full mx-auto ${isMushafMode && mushafViewMode === 'swipable' ? 'flex-1 flex flex-col min-h-0' : 'w-full'}`}>
          
          {isAudioMode && (
            <div className="divide-y divide-white/5">
              {allSurahs.map((s: any) => {
                const isActive = activeSurahId === s.id;
                return (
                  <div key={s.id} className="flex items-center justify-between py-4 group gap-2">
                    <div className="flex items-center space-x-3 md:space-x-4 flex-1 min-w-0">
                      <div className={`shrink-0 relative w-10 h-10 flex items-center justify-center transition-colors ${isActive ? 'text-[var(--q-accent-bold)]' : 'text-[var(--q-accent)]'}`}>
                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="4">
                          <polygon points="50,5 82,18 95,50 82,82 50,95 18,82 5,50 18,18" />
                        </svg>
                        <span className="text-sm font-bold">{s.id}</span>
                      </div>
                      
                      <div className="flex flex-col flex-1 min-w-0">
                        <h3 className={`text-xl md:text-2xl font-bold transition-colors font-arabic leading-tight pt-1 ${isActive ? 'text-[var(--q-accent)]' : 'text-[var(--q-text)]'}`}>
                          {surahNamesArabic[s.id]}
                        </h3>
                        <span className={`text-[13px] md:text-sm font-bold mt-1 leading-snug truncate ${isActive ? 'text-[var(--q-accent)]' : 'text-[var(--q-text-muted)]'}`}>
                          {s.englishName}
                        </span>
                        <div className="flex items-center text-[11px] md:text-xs text-[var(--q-accent)] font-medium space-x-1 mt-1">
                          <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                          <span>{s.versesCount} verses</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 md:space-x-3 shrink-0 z-10 relative">
                      <button 
                        onClick={() => {
                          const speeds = [0.5, 1, 1.25, 1.5, 2];
                          const currentIndex = speeds.indexOf(playbackSpeed);
                          const nextSpeed = speeds[(currentIndex + 1) % speeds.length];
                          setPlaybackSpeed(nextSpeed);
                          if (audioRef.current) audioRef.current.playbackRate = nextSpeed;
                        }}
                        className="w-10 h-10 rounded-full border-2 border-white/20 flex items-center justify-center text-[10px] font-bold text-[var(--q-text)] hover:bg-[var(--q-border)] transition-colors"
                      >
                        {playbackSpeed}x
                      </button>
                      <button 
                        onClick={() => togglePlay(s.id)}
                        className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-colors ${
                          isActive && isPlaying 
                            ? 'bg-[var(--q-accent-bold)] border-indigo-500 text-[var(--q-text)] shadow-lg shadow-indigo-500/30' 
                            : 'border-white/20 text-[var(--q-text)] hover:bg-[var(--q-border)]'
                        }`}
                      >
                        {isActive && isPlaying ? (
                          <Pause className="w-4 h-4" fill="currentColor" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" fill="currentColor" />
                        )}
                      </button>
                      <button 
                        onClick={() => handleDownload(s.id, s.englishName)}
                        className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1c234a] hover:bg-indigo-50 transition-colors shadow-sm"
                      >
                        <Download className="w-4 h-4" strokeWidth={3} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Header Card */}
          {!isMushafMode && !isAudioMode && (
            <div className="bg-gradient-to-br from-[var(--q-card)] to-[var(--q-bg)] rounded-3xl p-4 text-center text-[var(--q-text)] shadow-xl shadow-[var(--q-bg)]/20 relative overflow-hidden mb-4">
               {/* Subtle decorative crescent — much smaller and properly positioned */}
               <div className="absolute top-3 right-4 opacity-[0.07] pointer-events-none" aria-hidden="true">
                 <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                   <path d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                 </svg>
               </div>
               
               <div className="relative z-10">
                 <h2 className="text-4xl font-bold mb-2 font-arabic leading-relaxed">{surahNamesArabic[surah.id]}</h2>
                 <p className="text-[var(--q-accent)] text-lg font-bold mb-4 opacity-90">{surah.englishName}</p>
                 
                 <div className="flex items-center justify-center text-[10px] font-semibold uppercase tracking-widest text-[var(--q-text-muted)] mb-3 border-b border-[var(--q-border)] pb-2 w-3/4 mx-auto">
                   <span>{['Mecca', 'Meccan'].includes(surah.revelationType) ? 'MECCAN' : 'MEDINAN'}</span>
                   <span className="w-1 h-1 rounded-full bg-[var(--q-accent)] mx-2"></span>
                   <span>{surah.verses.length} VERSES</span>
                 </div>
                 
                 {/* Play Full Surah Button */}
                 {!isPlaying && activeVerseId === null && surah.verses.length > 0 && (
                   <div className="flex justify-center items-center mb-3">
                     <button 
                       onClick={() => playFullSurah(surah.id)}
                       className="mx-auto flex items-center justify-center gap-2 bg-[var(--q-card)] hover:bg-[var(--q-card-hover)] transition-colors text-[var(--q-text)] py-2.5 px-6 rounded-full font-medium shadow-sm backdrop-blur-sm group/btn border border-[var(--q-border)]"
                     >
                       <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                       <span>Listen to Surah</span>
                     </button>
                   </div>
                 )}
                 
                 {surah.id !== 9 && surah.id !== 1 && (
                    <h2 className="font-arabic pb-2 pt-1 mb-6 text-[var(--q-text)]" style={{ fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif', fontSize: `min(${arabicFontSize * 1.3}px, 4.5dvh)`, lineHeight: '1.4' }}>
                      بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                    </h2>
                  )}
               </div>
            </div>
          )}

          {/* Verses List / Mushaf View */}
          {!isAudioMode && (
            isMushafMode ? (
            <div 
              ref={mushafScrollRef}
              data-quran-mushaf-scroll
              className={mushafViewMode === 'swipable'
                ? "flex flex-1 min-h-0 overflow-x-auto snap-x snap-mandatory w-full"
                : "max-w-3xl mx-auto w-full px-4"}
              style={{ '--mushaf-font-size': `${arabicFontSize}px`, touchAction: 'pan-x pan-y', ...(mushafViewMode === 'swipable' ? { scrollbarWidth: 'none' } : {}) } as CSSProperties}
              dir={mushafViewMode === 'swipable' ? "rtl" : undefined}
              onScrollCapture={cancelVerseHold}
            >
              {pages.map((pageData, index) => (
                <div 
                  id={`mushaf-page-${pageData.page}`}
                  data-page={pageData.page}
                  key={pageData.page} 
                  className={mushafViewMode === 'swipable'
                    ? "min-w-full w-full h-full overflow-y-auto overscroll-y-contain shrink-0 snap-start px-4 py-4"
                    : "mb-8"}
                >
                  <div className="max-w-3xl mx-auto w-full">
                    {/* Mushaf Mode Bismillah (First Page Only) */}
                    {index === 0 && surah.id !== 9 && surah.id !== 1 && (
                       <div className="text-center pb-4 border-b border-[var(--q-border)] mb-8">
                          <h2 className="font-arabic text-[var(--q-text)]" style={{ fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif', fontSize: mushafViewMode === 'swipable' ? `min(${arabicFontSize * 1.5}px, 5dvh)` : '2.25rem', lineHeight: mushafViewMode === 'swipable' ? '2.1' : '2.5' }}>
                            بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
                          </h2>
                       </div>
                    )}
                    <div 
                      className="text-right"
                      style={{ direction: 'rtl', lineHeight: mushafViewMode === 'swipable' ? '2.1' : '2.5' }}
                  >
                    {pageData.verses.map((verse: any) => {
                      const isActive = activeSurahId === surah.id && activeVerseId === verse.id;
                      return (
                         <span 
                            id={`verse-${verse.id}`}
                            key={verse.id}
                            role="button"
                            tabIndex={0}
                            aria-haspopup="dialog"
                            className={`inline cursor-pointer select-none leading-loose [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--q-accent)] ${isActive ? 'text-[var(--q-accent)] bg-[var(--q-card-hover)]/40 rounded-lg' : 'text-[var(--q-text)]'}`}
                            onPointerDown={event => startVerseHold(event, verse.id)}
                            onPointerMove={trackVerseHold}
                            onPointerUp={finishVerseHold}
                            onPointerCancel={cancelVerseHold}
                            onPointerLeave={cancelVerseHold}
                            onContextMenu={event => event.preventDefault()}
                            onClick={event => { if (event.detail === 0 && !pinchingRef.current) setActionVerseId(verse.id); }}
                            onKeyDown={event => {
                              if (event.key !== 'Enter' && event.key !== ' ') return;
                              event.preventDefault();
                              if (!event.repeat) setActionVerseId(verse.id);
                            }}
                         >
                            <span
                              className="font-arabic"
                              style={{ 
                                fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif',
                                fontSize: 'var(--mushaf-font-size)',
                                lineHeight: mushafViewMode === 'swipable' ? '2.1' : '2.5',
                                wordSpacing: '0.15em'
                              }}
                            >
                               {verse.arabic}
                            </span>
                            <span className="inline-flex items-center justify-center mx-2 text-[var(--q-accent)] relative align-middle" style={{ width: 'max(30px, calc(var(--mushaf-font-size) * 1.2))', height: 'max(30px, calc(var(--mushaf-font-size) * 1.2))' }}>
                              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="4">
                                <circle cx="50" cy="50" r="45" stroke="currentColor" strokeWidth="2" strokeDasharray="4 2" />
                                <circle cx="50" cy="50" r="38" stroke="currentColor" strokeWidth="1" />
                              </svg>
                              <span style={{ fontSize: 'max(10px, calc(var(--mushaf-font-size) * 0.4))' }} className="font-bold translate-y-[2px]">{toArabicNumeral(verse.id)}</span>
                            </span>
                            {' '}
                         </span>
                      );
                    })}
                  </div>
                  
                  {/* Page Separator */}
                  {mushafViewMode !== 'swipable' && (
                    <div className="flex items-center justify-center text-[var(--q-accent)]/50 mt-8 mb-4">
                       <div className="h-px bg-[var(--q-border)] flex-1"></div>
                       <span className="px-4 text-xs font-semibold">{pageData.page}</span>
                       <div className="h-px bg-[var(--q-border)] flex-1"></div>
                    </div>
                  )}
                  

                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div 
              className="max-w-3xl mx-auto w-full px-2"
              dir="ltr"
            >
              {pages.map((pageData, index) => (
                <div 
                  id={`mushaf-page-${pageData.page}`}
                  data-page={pageData.page}
                  key={pageData.page} 
                  className="mb-8"
                >
                  <div className="max-w-3xl mx-auto w-full">
                    <div className="divide-y divide-white/10">
                      {pageData.verses.map((verse: any, vIndex: number) => {
                  const isActive = activeSurahId === surah.id && activeVerseId === verse.id;

                  const animationProps = {};

                  return (
                <motion.div 
                  {...animationProps as any}
                  id={`verse-${verse.id}`}
                  key={`verse-${verse.id}`} 
                  className={`py-6`}
                >
                  <>
                    <div className="flex items-center justify-between mb-4 relative">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                          isActive ? 'bg-[var(--q-accent)] text-[var(--q-bg)] shadow-md scale-110' : 'bg-[var(--q-card)] text-[var(--q-text-muted)]'
                        }`}>
                          {verse.id}
                        </div>
                        
                        <div className="flex items-center space-x-2 text-[var(--q-text-subtle)]">
                          <div className="relative">
                            <button 
                              aria-label={isVerseSaved(surah.id, verse.id) ? `Remove bookmark for verse ${verse.id}` : `Bookmark verse ${verse.id}`}
                              aria-pressed={isVerseSaved(surah.id, verse.id)}
                              onClick={(e) => { e.stopPropagation(); toggleSavedVerse(surah.id, verse.id); }}
                              className={`min-w-11 min-h-11 p-2 transition-colors rounded-full ${isVerseSaved(surah.id, verse.id) ? 'text-[#d97706] bg-[#d97706]/10' : 'hover:text-[var(--q-accent)] hover:bg-[var(--q-card-hover)]'}`}
                            >
                              <Bookmark className="w-5 h-5" fill={isVerseSaved(surah.id, verse.id) ? 'currentColor' : 'none'} />
                            </button>
                          </div>
                          
                          <div className="relative">
                            <button 
                              aria-label={`Repeat verse ${verse.id}`}
                              aria-expanded={showLoopMenuFor === verse.id}
                              onClick={(e) => { e.stopPropagation(); setShowLoopMenuFor(showLoopMenuFor === verse.id ? null : verse.id); }}
                              className={`min-w-11 min-h-11 p-2 transition-colors rounded-full ${verseLoopConfig[verse.id] > 0 ? 'text-[var(--q-accent)] bg-[var(--q-card-hover)]' : 'hover:text-[var(--q-accent)] hover:bg-[var(--q-card-hover)]'}`}
                            >
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                              {verseLoopConfig[verse.id] > 0 && <span className="absolute -top-1 -right-1 bg-[var(--q-accent-bold)] text-[var(--q-text)] text-[9px] font-bold px-1.5 py-0.5 rounded-full">{verseLoopConfig[verse.id] === Infinity ? '∞' : verseLoopConfig[verse.id]}</span>}
                            </button>
                            
                            {showLoopMenuFor === verse.id && (
                              <div className="absolute right-0 top-full mt-2 bg-[var(--q-bg)] rounded-xl shadow-xl border border-[var(--q-border)] p-2 z-50 flex flex-col w-32">
                                <span className="text-xs font-semibold text-[var(--q-text-subtle)] mb-2 px-2">Repeat</span>
                                {[
                                  { label: 'None', val: 0 },
                                  { label: '3 Times', val: 3 },
                                  { label: '5 Times', val: 5 },
                                  { label: 'Infinite', val: Infinity }
                                ].map(opt => (
                                  <button 
                                    key={opt.label}
                                    onClick={(e) => { e.stopPropagation(); handleSetLoopCount(verse.id, opt.val); }}
                                    className={`text-left px-3 py-2 text-sm rounded-lg font-medium transition-colors ${verseLoopConfig[verse.id] === opt.val ? 'bg-[var(--q-card-hover)] text-[var(--q-accent)]' : 'text-[var(--q-text-muted)] hover:bg-[var(--q-card)]'}`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                          
                          <button
                            aria-label={`${isActive && isPlaying ? 'Pause' : 'Play'} verse ${verse.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayAudioClicked(verse.id);
                            }}
                            className={`min-w-11 min-h-11 p-2 transition-all rounded-full ${isActive ? 'text-[var(--q-bg)] bg-[var(--q-accent)] shadow-md scale-110' : 'text-[var(--q-text-muted)] hover:text-[var(--q-accent)] hover:bg-[var(--q-card-hover)]'}`}
                          >
                            {isActive && isPlaying ? (
                              <svg className="w-6 h-6 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M6 4h4v16H6zm8 0h4v16h-4z" />
                              </svg>
                            ) : (
                              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 relative">
                        <div className={`text-right transition-all duration-500 break-words ${isActive ? 'text-[var(--q-accent)]' : 'text-[var(--q-text)]'}`}>
                          {showWordByWord && verse.words && verse.words.length > 0 ? (
                            <div className="flex flex-wrap gap-x-6 gap-y-8 justify-start" dir="rtl">
                              {verse.words.map((word: any, i: number) => (
                                <div key={i} className="flex flex-col items-center justify-start group cursor-pointer rounded-xl p-2 -m-2 hover:bg-[var(--q-card-hover)]/30 transition-colors">
                                  <span 
                                    className="font-arabic transition-colors group-hover:text-[var(--q-accent)]"
                                    style={{ 
                                      fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif',
                                      fontSize: `${arabicFontSize * 1.2}px`,
                                      lineHeight: '1.8'
                                    }}
                                  >
                                    {word.text_uthmani}
                                  </span>
                                  {word.translation && word.translation.text && (
                                    <span className="text-[13px] text-[var(--q-text-subtle)] mt-2 text-center leading-tight group-hover:text-[var(--q-accent)] transition-colors font-medium max-w-[120px]">
                                      {word.translation.text}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p 
                              className="leading-loose font-arabic transition-all" 
                              style={{ 
                                fontFamily: arabicFont === 'Amiri' ? 'var(--font-arabic), "Amiri", serif' : '"Scheherazade New", serif',
                                lineHeight: '2',
                                fontSize: `${arabicFontSize}px`
                              }}
                              dir="rtl"
                            >
                              {verse.arabic}
                            </p>
                          )}
                        </div>

                        <div className={`transition-all duration-500 opacity-100`}>
                          <p 
                            className="text-[var(--q-text-muted)] leading-relaxed text-left font-medium transition-all break-words"
                            style={{ fontSize: `${translationFontSize}px` }}
                          >
                            {verse.malayalam}
                          </p>
                        </div>
                      </div>
                  </>
                </motion.div>
                  );
                })}
                    </div>
                  </div>
                  {/* Page Separator */}
                  {mushafViewMode !== 'swipable' && (
                    <div className="flex items-center justify-center text-[var(--q-accent)]/50 mt-8 mb-4">
                       <div className="h-px bg-[var(--q-border)] flex-1"></div>
                       <span className="px-4 text-xs font-semibold">{pageData.page}</span>
                       <div className="h-px bg-[var(--q-border)] flex-1"></div>
                    </div>
                  )}
                  

                </div>
              ))}
            </div>
          ))}
        </div>
      </main>

      <dialog
        ref={ayahActionsRef}
        aria-labelledby="ayah-actions-heading"
        onClose={() => { setActionVerseId(null); setShowAyahMeaning(false); }}
        onClick={event => { if (event.target === event.currentTarget) closeAyahActions(); }}
        className="fixed inset-x-0 bottom-0 top-auto mx-auto mt-auto w-full max-w-md overflow-visible border-0 bg-transparent p-0 text-[var(--q-text)] backdrop:bg-black/50"
      >
        {actionVerseId !== null && (() => {
          const isCurrentAyah = activeSurahId === surah.id && activeVerseId === actionVerseId;
          const isSaved = isVerseSaved(surah.id, actionVerseId);
          const meaning = surah.verses.find(verse => verse.id === actionVerseId)?.malayalam?.trim();
          const optionClass = 'min-h-11 rounded-xl border border-[var(--q-border)] bg-[var(--q-bg)] px-3 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--q-accent)] disabled:opacity-45';
          return (
            <section className="max-h-[80dvh] overflow-y-auto overscroll-contain rounded-t-3xl border border-[var(--q-border)] bg-[var(--q-card)] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="ayah-actions-heading" className="text-lg font-bold">Ayah {actionVerseId}</h2>
                <button type="button" onClick={closeAyahActions} className={optionClass}>Close</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={optionClass} onClick={() => handlePlayAudioClicked(actionVerseId)}>
                  {isCurrentAyah && isPlaying ? 'Pause' : 'Play'}
                </button>
                <button type="button" className={optionClass} onClick={stopAudio} disabled={!isCurrentAyah}>Stop</button>
                <button type="button" className={`${optionClass} col-span-2`} onClick={() => toggleSavedVerse(surah.id, actionVerseId, 'mushaf')}>
                  {isSaved ? 'Remove bookmark' : 'Save to bookmarks'}
                </button>
                <button type="button" className={`${optionClass} col-span-2`} aria-expanded={showAyahMeaning}
                  aria-controls="ayah-meaning" onClick={() => setShowAyahMeaning(!showAyahMeaning)}>
                  {showAyahMeaning ? 'Hide meaning' : 'Show meaning'}
                </button>
              </div>
              <div id="ayah-meaning" hidden={!showAyahMeaning} className="mt-4 rounded-xl border border-[var(--q-border)] p-4">
                <h3 className="mb-2 text-sm font-semibold text-[var(--q-accent)]">Malayalam meaning</h3>
                {meaning ? (
                  <p lang="ml" className="leading-relaxed text-[var(--q-text)]" style={{ fontSize: translationFontSize }}>{meaning}</p>
                ) : (
                  <p className="text-sm text-[var(--q-text-muted)]">No Malayalam translation is available for this ayah.</p>
                )}
              </div>
            </section>
          );
        })()}
      </dialog>

      {/* Toast Notification for Download */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[90%] max-w-md z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-[#d97706] text-[var(--q-text)] px-4 py-4 rounded-xl shadow-xl flex items-start gap-3">
             <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
             <p className="text-sm font-bold leading-snug">{toastMessage}</p>
          </div>
        </div>
      )}

      {/* Bottom Page Navigator */}
      {isMushafMode && mushafViewMode === 'swipable' && pages.length > 0 && (
        <div className="shrink-0 z-40 flex justify-center px-4 py-2 border-t border-[var(--q-border)] bg-[var(--q-bg)]">
          <div className="w-full max-w-sm px-2 rounded-full bg-[var(--q-card)] flex items-center justify-between">
            {/* Next page (visually left arrow in RTL, meaning go deeper into the book) */}
            <button
              className="p-3 text-[var(--q-text)] hover:text-[var(--q-accent)] hover:bg-[var(--q-card-hover)] rounded-full transition-all active:scale-90 disabled:opacity-20"
              onClick={handleNextPage}
              disabled={currentPage === pages.length - 1}
              aria-label="Next page"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
            </button>
            
            <div className="relative flex items-center hover:bg-[var(--q-card-hover)] rounded-full px-3 py-1.5 transition-colors">
              <select 
                aria-label="Quran page"
                value={currentPage}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  setCurrentPage(idx);
                  goToPageIndex(idx);
                }}
                className="bg-transparent text-[var(--q-text)] font-bold text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--q-accent)] cursor-pointer appearance-none px-4 py-1 pr-6 text-center z-10"
              >
                {pages.map((p, i) => <option key={p.page} value={i} className="bg-[var(--q-bg)] text-[var(--q-text)]">Page {p.page}</option>)}
              </select>
              <svg className="w-4 h-4 text-[var(--q-accent)] absolute right-2 pointer-events-none opacity-80" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
            </div>

            {/* Prev page (visually right arrow in RTL, meaning go back to earlier pages) */}
            <button
              className="p-3 text-[var(--q-text)] hover:text-[var(--q-accent)] hover:bg-[var(--q-card-hover)] rounded-full transition-all active:scale-90 disabled:opacity-20"
              onClick={handlePrevPage}
              disabled={currentPage === 0}
              aria-label="Previous page"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
