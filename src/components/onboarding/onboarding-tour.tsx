'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/hooks/use-auth';
import { APP_TOUR, pageTourFor, type Tour, type TourStep } from './tours';

/**
 * Guided tours. The first time someone opens the web app they get the general
 * tour (APP_TOUR); after it, and on the first visit of every page, they get
 * that page's guide (PAGE_TOURS). Steps point at elements marked with
 * `data-tour="..."`; steps whose element isn't rendered (a button the role
 * can't use, an empty list) are left out, and a step whose element isn't
 * visible (the sidebar on a phone) is shown as a centred card. Each tour is
 * shown once per user per browser; the account menu replays the general tour
 * and the "?" button in the header replays the page's guide.
 */

const START_EVENT = 'deconto:start-tour';

type StartKind = 'app' | 'page';

function storageKey(userId: string, tourId: string) {
  return `deconto:tour-done:${userId}:${tourId}`;
}

function isDone(userId: string, tourId: string): boolean {
  try {
    if (localStorage.getItem(storageKey(userId, tourId)) === '1') return true;
    // Key used before page guides existed.
    return tourId === 'app' && localStorage.getItem(`deconto:onboarding-tour-done:${userId}`) === '1';
  } catch {
    return true; // Storage blocked: don't nag on every visit.
  }
}

function markDone(userId: string, tourId: string) {
  try {
    localStorage.setItem(storageKey(userId, tourId), '1');
  } catch {
    // Ignore: worst case the tour shows again next time.
  }
}

/** Opens the general tour again, e.g. from the account menu. */
export function startOnboardingTour() {
  window.dispatchEvent(new CustomEvent<StartKind>(START_EVENT, { detail: 'app' }));
}

/** Opens the current page's guide again, e.g. from the header. */
export function startPageTour() {
  window.dispatchEvent(new CustomEvent<StartKind>(START_EVENT, { detail: 'page' }));
}

export { pageTourFor };

function findTarget(target: string | undefined): HTMLElement | null {
  if (!target) return null;
  // The sidebar is rendered twice (desktop and mobile drawer): take the visible one.
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  return all.find((el) => el.getClientRects().length > 0) ?? null;
}

function isRendered(target: string) {
  return document.querySelector(`[data-tour="${target}"]`) != null;
}

/** Resolves once the page has loaded its data (no skeletons left), or after a timeout. */
function whenPageReady(tour: Tour, signal: { cancelled: boolean }): Promise<void> {
  const started = Date.now();
  return new Promise((resolve) => {
    function check() {
      if (signal.cancelled) return;
      const elapsed = Date.now() - started;
      const loading = document.querySelector('main .animate-pulse') != null;
      const anyTarget = tour.steps.some((s) => s.target && isRendered(s.target));
      if ((elapsed >= 600 && !loading && anyTarget) || elapsed >= 5000) resolve();
      else window.setTimeout(check, 200);
    }
    check();
  });
}

/** The part of an element's box inside the viewport, so the highlight stays on screen. */
function visiblePart(r: DOMRect): DOMRect {
  const margin = PAD + 2;
  const left = Math.max(r.left, margin);
  const top = Math.max(r.top, margin);
  const right = Math.min(r.right, window.innerWidth - margin);
  const bottom = Math.min(r.bottom, window.innerHeight - margin);
  return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}

const CARD_WIDTH = 340;
const GAP = 16;
const PAD = 6;

type Placement = 'right' | 'bottom' | 'top' | 'center';

function placeCard(rect: DOMRect | null, cardHeight: number) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(CARD_WIDTH, vw - 32);
  if (!rect) {
    return { placement: 'center' as Placement, left: (vw - width) / 2, top: Math.max(16, (vh - cardHeight) / 2), width };
  }
  const clampX = (x: number) => Math.min(Math.max(16, x), vw - width - 16);
  const clampY = (y: number) => Math.min(Math.max(16, y), vh - cardHeight - 16);
  if (rect.right + PAD + GAP + width <= vw - 16) {
    return {
      placement: 'right' as Placement,
      left: rect.right + PAD + GAP,
      top: clampY(rect.top + rect.height / 2 - cardHeight / 2),
      width,
    };
  }
  if (rect.bottom + PAD + GAP + cardHeight <= vh - 16) {
    return {
      placement: 'bottom' as Placement,
      left: clampX(rect.right - width),
      top: rect.bottom + PAD + GAP,
      width,
    };
  }
  if (rect.top - PAD - GAP - cardHeight >= 16) {
    return {
      placement: 'top' as Placement,
      left: clampX(rect.right - width),
      top: rect.top - PAD - GAP - cardHeight,
      width,
    };
  }
  // A large element (a whole table): put the card inside its visible part.
  return {
    placement: 'bottom' as Placement,
    left: clampX(rect.right - width - 16),
    top: clampY(Math.max(rect.top, 0) + 16),
    width,
  };
}

interface ActiveTour {
  id: string;
  steps: TourStep[];
}

export function OnboardingTour() {
  const { user } = useAuth();
  const pathname = usePathname();
  const [active, setActive] = useState<ActiveTour | null>(null);
  const [index, setIndex] = useState(0);
  // Bumped when a tour ends, so the next one due (e.g. the page guide after
  // the general tour) gets scheduled.
  const [finishedCount, setFinishedCount] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardHeight, setCardHeight] = useState(240);
  const [cardEl, setCardEl] = useState<HTMLDivElement | null>(null);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const step = active?.steps[index];

  const start = useCallback(
    (tour: Tour) => {
      if (!user) return;
      const steps = tour.steps.filter(
        (s) => (!s.roles || s.roles.includes(user.role)) && (!s.target || isRendered(s.target))
      );
      if (steps.length === 0) {
        markDone(user.id, tour.id);
        return;
      }
      setIndex(0);
      setActive({ id: tour.id, steps });
    },
    [user]
  );

  // Starts whichever tour is due: the general one first, then the page's guide.
  useEffect(() => {
    if (!user || active) return;
    const signal = { cancelled: false };
    let timer: number | undefined;
    if (!isDone(user.id, APP_TOUR.id)) {
      timer = window.setTimeout(() => start(APP_TOUR), 700);
    } else {
      const tour = pageTourFor(pathname);
      if (tour && !isDone(user.id, tour.id)) {
        void whenPageReady(tour, signal).then(() => {
          if (!signal.cancelled) start(tour);
        });
      }
    }
    return () => {
      signal.cancelled = true;
      window.clearTimeout(timer);
    };
  }, [user, pathname, active, finishedCount, start]);

  // Leaving the page closes its guide without marking it as seen.
  useEffect(() => {
    setActive((current) => (current && current.id !== APP_TOUR.id ? null : current));
  }, [pathname]);

  useEffect(() => {
    function onStart(e: Event) {
      const kind = (e as CustomEvent<StartKind>).detail;
      const tour = kind === 'app' ? APP_TOUR : pageTourFor(pathnameRef.current);
      if (tour) start(tour);
    }
    window.addEventListener(START_EVENT, onStart);
    return () => window.removeEventListener(START_EVENT, onStart);
  }, [start]);

  const finish = useCallback(() => {
    if (user && active) markDone(user.id, active.id);
    setActive(null);
    setFinishedCount((n) => n + 1);
  }, [user, active]);

  const steps = active?.steps ?? [];
  const next = useCallback(() => {
    if (index >= steps.length - 1) finish();
    else setIndex((i) => i + 1);
  }, [index, steps.length, finish]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // Follow the highlighted element (scrolling, resizing, layout changes).
  useLayoutEffect(() => {
    if (!active || !step) return;
    const el = findTarget(step.target);
    if (el) {
      // A tall element (a long table) is shown from its top; others just enough to be seen.
      const tall = el.getBoundingClientRect().height > window.innerHeight * 0.6;
      el.scrollIntoView({ block: tall ? 'start' : 'nearest', behavior: 'smooth' });
    }
    function measure() {
      const target = findTarget(step!.target);
      const next = target ? visiblePart(target.getBoundingClientRect()) : null;
      setRect((prev) =>
        prev && next && prev.left === next.left && prev.top === next.top && prev.width === next.width && prev.height === next.height
          ? prev
          : next
      );
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const id = window.setInterval(measure, 250);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.clearInterval(id);
    };
  }, [active, step]);

  useLayoutEffect(() => {
    if (cardEl) setCardHeight(cardEl.offsetHeight);
  }, [cardEl, index, rect]);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') finish();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      else if (e.key === 'ArrowLeft') back();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, next, back, finish]);

  if (!active || !step) return null;

  const pos = placeCard(rect, cardHeight);
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Ghid">
      {/* Dimmed backdrop with a hole around the highlighted element. */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-xl transition-all duration-300 ease-out"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.62)',
          }}
        >
          <span className="tour-pulse absolute inset-0 rounded-xl border-2 border-blue-400" />
        </div>
      ) : (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity" />
      )}
      {/* Clicks outside the card don't reach the page while the tour runs. */}
      <div className="fixed inset-0" onClick={(e) => e.stopPropagation()} />

      <div
        key={index}
        ref={setCardEl}
        className={clsx(
          'tour-card fixed rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.35)] transition-[left,top] duration-300 ease-out',
          pos.placement === 'center' && 'text-center'
        )}
        style={{ left: pos.left, top: pos.top, width: pos.width }}
      >
        <div className={clsx('flex items-start gap-3', pos.placement === 'center' && 'flex-col items-center')}>
          {pos.placement === 'center' && (
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/30">
              <Sparkles size={22} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-blue-600">
              Pasul {index + 1} din {steps.length}
            </p>
            <h2 className="mt-1 text-base font-bold text-slate-950">{step.title}</h2>
          </div>
          {pos.placement !== 'center' && (
            <button
              onClick={finish}
              className="-mr-1 -mt-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Închide tutorialul"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">{step.body}</p>

        <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
          {steps.map((_, i) => (
            <span
              key={i}
              className={clsx(
                'h-1.5 rounded-full transition-all duration-300',
                i === index ? 'w-5 bg-blue-600' : i < index ? 'w-1.5 bg-blue-300' : 'w-1.5 bg-slate-200'
              )}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          {isLast ? (
            <span />
          ) : (
            <button onClick={finish} className="text-sm font-medium text-slate-500 hover:text-slate-700">
              Sari peste
            </button>
          )}
          <div className="flex gap-2">
            {!isFirst && (
              <button
                onClick={back}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft size={15} /> Înapoi
              </button>
            )}
            <button
              onClick={next}
              autoFocus
              className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/30 hover:bg-blue-700"
            >
              {isFirst && active.id === APP_TOUR.id ? 'Începe turul' : isLast ? 'Am înțeles' : 'Următorul'}
              {!isLast && <ArrowRight size={15} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
