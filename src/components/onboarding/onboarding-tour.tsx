'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, X } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuth } from '@/hooks/use-auth';
import type { UserRole } from '@/lib/api-types';

/**
 * Guided tour shown the first time someone opens the web app: it highlights
 * the main parts of the interface one at a time and explains what each does.
 * Steps point at elements marked with `data-tour="..."`; a step whose element
 * isn't on screen (a menu entry the role can't see, the sidebar on a phone)
 * is shown as a centred card instead. Seen once per user per browser; it can
 * be replayed from the account menu ("Tutorial aplicație").
 */

interface TourStep {
  /** `data-tour` value of the element to highlight; none for a centred card. */
  target?: string;
  title: string;
  body: string;
  roles?: UserRole[];
  /** Leave the step out when its element isn't rendered (e.g. one company only). */
  onlyIfPresent?: boolean;
}

const STEPS: TourStep[] = [
  {
    title: 'Bun venit în Deconto! 👋',
    body:
      'Îți arătăm în câțiva pași cum funcționează platforma. Angajații înregistrează deplasările și bonurile din aplicația mobilă, iar aici tu le verifici, le aprobi și generezi documentele pentru contabilitate.',
  },
  {
    target: 'company-switcher',
    title: 'Compania activă',
    body: 'Dacă lucrezi pentru mai multe firme, de aici schimbi compania. Tot ce vezi în aplicație ține de compania selectată.',
    onlyIfPresent: true,
  },
  {
    target: 'nav-dashboard',
    title: 'Dashboard',
    body: 'Imaginea de ansamblu: cheltuielile lunii, deconturile care așteaptă aprobare și evoluția costurilor.',
  },
  {
    target: 'nav-deconturi',
    title: 'Deconturi',
    body: 'Fiecare deplasare a unui angajat, cu traseul, kilometrii și cheltuielile ei. Le deschizi, le aprobi sau le respingi și generezi ordinul de deplasare. Bulina albastră arată câte așteaptă aprobarea ta.',
  },
  {
    target: 'nav-cheltuieli',
    title: 'Cheltuieli',
    body: 'Toate bonurile și facturile încărcate: combustibil, cazare, masă, diurnă. Le poți filtra, corecta și exporta.',
  },
  {
    target: 'nav-rapoarte',
    title: 'Rapoarte',
    body: 'Documentele generate: ordine de deplasare, foi de parcurs, rapoarte lunare și bonuri de consum. Cu „Generează luna” creezi dintr-un clic toate actele unei luni și le descarci ca ZIP.',
  },
  {
    target: 'nav-flota',
    title: 'Flotă',
    body: 'Mașinile companiei: consum normat, kilometraj și documente cu dată de expirare (ITP, RCA, rovinietă), pentru care primești notificări.',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
  },
  {
    target: 'nav-utilaje',
    title: 'Utilaje',
    body: 'Utilajele de lucru și bonurile de consum de combustibil împărțite pe ore lucrate.',
    roles: ['ADMIN', 'MANAGER', 'ACCOUNTANT'],
  },
  {
    target: 'nav-echipa',
    title: 'Echipă',
    body: 'Inviți angajații, managerii și contabilul și le stabilești rolul. Angajații primesc acces în aplicația mobilă.',
    roles: ['ADMIN', 'MANAGER'],
  },
  {
    target: 'nav-billing',
    title: 'Abonament',
    body: 'Planul companiei, câte mașini și câți utilizatori folosești și plata abonamentului.',
    roles: ['ADMIN'],
  },
  {
    target: 'nav-setari',
    title: 'Setări',
    body: 'Datele companiei și ale contului tău, care apar și pe documentele generate.',
  },
  {
    target: 'notifications',
    title: 'Notificări',
    body: 'Aici afli când un angajat trimite un decont sau când expiră un document al flotei.',
  },
  {
    target: 'user-menu',
    title: 'Contul tău',
    body: 'Din acest meniu îți gestionezi contul și poți relua oricând tutorialul, din „Tutorial aplicație”.',
  },
  {
    title: 'Totul e pregătit! 🚀',
    body: 'Primul pas recomandat: adaugă mașinile în Flotă și invită-ți echipa din Echipă. Apoi deconturile încep să apară aici pe măsură ce angajații le trimit.',
  },
];

const START_EVENT = 'deconto:start-onboarding-tour';

function storageKey(userId: string) {
  return `deconto:onboarding-tour-done:${userId}`;
}

/** Opens the tour again, e.g. from the account menu. */
export function startOnboardingTour() {
  window.dispatchEvent(new Event(START_EVENT));
}

function findTarget(target: string | undefined): HTMLElement | null {
  if (!target) return null;
  // The sidebar is rendered twice (desktop and mobile drawer): take the visible one.
  const all = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  return all.find((el) => el.getClientRects().length > 0) ?? null;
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
  return {
    placement: 'top' as Placement,
    left: clampX(rect.right - width),
    top: clampY(rect.top - PAD - GAP - cardHeight),
    width,
  };
}

export function OnboardingTour() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [cardHeight, setCardHeight] = useState(240);
  const [cardEl, setCardEl] = useState<HTMLDivElement | null>(null);

  const steps = useMemo(() => {
    if (!open || !user) return [];
    return STEPS.filter(
      (s) =>
        (!s.roles || s.roles.includes(user.role)) &&
        (!s.onlyIfPresent || document.querySelector(`[data-tour="${s.target}"]`))
    );
  }, [open, user]);
  const step = steps[index];

  // First visit: start once the page has rendered.
  useEffect(() => {
    if (!user) return;
    let done = false;
    try {
      done = localStorage.getItem(storageKey(user.id)) === '1';
    } catch {
      done = true; // Storage blocked: don't nag on every visit.
    }
    if (done) return;
    const t = window.setTimeout(() => {
      setIndex(0);
      setOpen(true);
    }, 700);
    return () => window.clearTimeout(t);
  }, [user]);

  useEffect(() => {
    function onStart() {
      setIndex(0);
      setOpen(true);
    }
    window.addEventListener(START_EVENT, onStart);
    return () => window.removeEventListener(START_EVENT, onStart);
  }, []);

  const finish = useCallback(() => {
    setOpen(false);
    if (user) {
      try {
        localStorage.setItem(storageKey(user.id), '1');
      } catch {
        // Ignore: worst case the tour shows again next time.
      }
    }
  }, [user]);

  const next = useCallback(() => {
    if (index >= steps.length - 1) finish();
    else setIndex((i) => i + 1);
  }, [index, steps.length, finish]);
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), []);

  // Follow the highlighted element (scrolling, resizing, layout changes).
  useLayoutEffect(() => {
    if (!open || !step) return;
    const el = findTarget(step.target);
    el?.scrollIntoView({ block: 'nearest' });
    function measure() {
      const target = findTarget(step!.target);
      setRect(target ? target.getBoundingClientRect() : null);
    }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const id = window.setInterval(measure, 400);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.clearInterval(id);
    };
  }, [open, step]);

  useLayoutEffect(() => {
    if (cardEl) setCardHeight(cardEl.offsetHeight);
  }, [cardEl, index, rect]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') finish();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') next();
      else if (e.key === 'ArrowLeft') back();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, next, back, finish]);

  if (!open || !step) return null;

  const pos = placeCard(rect, cardHeight);
  const isFirst = index === 0;
  const isLast = index === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Tutorial aplicație">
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
              {isFirst ? 'Începe turul' : isLast ? 'Am înțeles' : 'Următorul'}
              {!isLast && <ArrowRight size={15} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
