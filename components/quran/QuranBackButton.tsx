import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function QuranBackButton({ href = '/quran', label = 'Back to Quran' }: { href?: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--q-border)] bg-[var(--q-card)] text-[var(--q-text)] transition-colors hover:bg-[var(--q-card-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--q-accent)] active:bg-[var(--q-card-hover)]"
    >
      <ChevronLeft className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
    </Link>
  );
}
