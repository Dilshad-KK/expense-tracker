export function resetQuranScroll(content: HTMLElement | null) {
  const origin = { top: 0, left: 0, behavior: 'instant' } as const;
  content?.querySelector<HTMLElement>('[data-quran-mushaf-scroll]')?.scrollTo(origin);
  content?.querySelector<HTMLElement>('[data-quran-mushaf-scroll] [data-page]')?.scrollTo(origin);
  content?.scrollTo(origin);
  content?.closest<HTMLElement>('[data-quran-scroll-container]')?.scrollTo(origin);
  window.scrollTo(origin);
}
