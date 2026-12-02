'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';
import type { User } from '@/lib/api-types';
import { getAppPath } from '@/lib/api-url';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AuthHero } from '@/components/auth/auth-hero';

export default function LoginPage() {
  const t = useTranslations('auth');
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(getAppPath('/session/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json() as { accessToken?: string; user?: User; message?: string };
      if (!res.ok) throw new Error(data.message ?? t('loginError'));
      if (data.accessToken && data.user) {
        login(data.accessToken, data.user);
        if (data.user.role === 'EMPLOYEE') {
          router.push('/mobile-only');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('loginError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.08fr_0.92fr]">
      <AuthHero />

      {/* Auth form */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f8fc] px-4 py-10 sm:px-6">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-blue-200/40 blur-3xl lg:hidden" />
        <div className="relative w-full max-w-md animate-fade-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_60px_rgba(30,41,59,0.12)] sm:p-8">
          <div className="mb-8">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md">
                <span className="text-base font-black text-white">D</span>
              </div>
              <p className="text-xl font-bold tracking-tight text-slate-950">Deconto</p>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">{t('login')}</h2>
            <p className="mt-2 text-slate-500">Intră în panoul companiei tale.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('email')}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="app-input w-full"
                placeholder="email@companie.ro"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">{t('password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="app-input w-full"
                placeholder="••••••••"
              />
              <div className="mt-1.5 text-right">
                <Link href="/forgot-password" className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline">
                  {t('forgotPassword')}
                </Link>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.32)] transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-[0_10px_26px_rgba(37,99,235,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none"
            >
              {loading ? t('loggingIn') : t('loginButton')}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {t('noAccount')}{' '}
            <Link href="/register" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              {t('createAccountLink')}
            </Link>
          </p>

          <p className="mt-4 text-center text-xs text-slate-400">
            Acces securizat · Datele companiei tale sunt protejate
          </p>
        </div>
      </section>
    </div>
  );
}
