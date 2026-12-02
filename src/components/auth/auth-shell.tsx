import { AuthHero } from '@/components/auth/auth-hero';

/** Hero on the left + white card on the right, shared by the auth pages. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.08fr_0.92fr]">
      <AuthHero />
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f8fc] px-4 py-10 sm:px-6">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-blue-200/40 blur-3xl lg:hidden" />
        <div className="relative w-full max-w-md animate-fade-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_60px_rgba(30,41,59,0.12)] sm:p-8">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md">
              <span className="text-base font-black text-white">D</span>
            </div>
            <p className="text-xl font-bold tracking-tight text-slate-950">Deconto</p>
          </div>
          {children}
        </div>
      </section>
    </div>
  );
}

export const authButtonClass =
  'mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.32)] transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-[0_10px_26px_rgba(37,99,235,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none';
