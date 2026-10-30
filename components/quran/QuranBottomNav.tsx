'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, BookOpen, Headphones, Settings, Compass } from 'lucide-react';

export default function QuranBottomNav() {
  const pathname = usePathname() || "";

  const tabs = [
    {
      id: 'home',
      href: '/',
      icon: <Home className="w-5 h-5" />,
      label: 'Home'
    },
    {
      id: 'mushaf',
      href: '/quran',
      // We consider it active if we are exactly on /quran or reading a surah, 
      // but not audio, settings, or discover.
      isActive: pathname === '/quran' || (pathname.startsWith('/quran/') && !pathname.includes('/audio') && !pathname.includes('/settings') && !pathname.includes('/discover') && !pathname.includes('/mosque')),
      icon: <BookOpen className="w-5 h-5" />,
      label: 'Mushaf'
    },
    {
      id: 'discover',
      href: '/quran/discover',
      isActive: pathname.includes('/discover'),
      icon: <Compass className="w-5 h-5" />,
      label: 'Discover'
    },
    {
      id: 'audio',
      href: '/quran/audio',
      isActive: pathname.includes('/audio'),
      icon: <Headphones className="w-5 h-5" />,
      label: 'Audio'
    },
    {
      id: 'settings',
      href: '/quran/settings',
      isActive: pathname.includes('/settings'),
      icon: <Settings className="w-5 h-5" />,
      label: 'Settings'
    }
  ];

  return (
    <div className="shrink-0 w-full z-50 bg-[var(--q-bg)] border-t border-[var(--q-border)] pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-md mx-auto">
        <nav aria-label="Quran navigation" className="px-2 py-2 grid grid-cols-5 gap-1">
          {tabs.map((tab) => {
            // Determine active state manually if provided, otherwise exact match
            const isActive = tab.isActive !== undefined ? tab.isActive : pathname === tab.href;

            return (
              <Link 
                key={tab.id}
                href={tab.href}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                className={`min-w-0 flex items-center justify-center rounded-xl min-h-12 px-1 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--q-accent)] ${
                  isActive ? 'bg-[var(--q-card)] text-[var(--q-text)]' : 'text-[var(--q-text-muted)] hover:bg-[var(--q-card)]'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  {tab.icon}
                  <span className="text-[10px] font-semibold">{tab.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
