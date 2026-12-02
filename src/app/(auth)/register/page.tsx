'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ArrowRight, Building2, Gift } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import type { User } from '@/lib/api-types';
import { getAppPath } from '@/lib/api-url';
import { AuthHero } from '@/components/auth/auth-hero';

const MIN_PASSWORD_LENGTH = 8;

export default function RegisterPage() {
  const t = useTranslations('auth');
  const { login } = useAuth();
  const router = useRouter();
  const [companyName, setCompanyName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function validate(): string | null {
    if (password.length < MIN_PASSWORD_LENGTH) return t('passwordTooShort');
    if (password !== confirmPassword) return t('passwordMismatch');
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validationError = validate();
    setError(validationError);
    if (validationError) return;

    setLoading(true);
    try {
      const res = await fetch(getAppPath('/session/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: companyName.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json() as { accessToken?: string; user?: User; message?: string };
      if (!res.ok) {
        if (res.status === 409) throw new Error(t('emailTaken'));
        if (res.status === 400) throw new Error(t('validationError'));
        throw new Error(t('registerError'));
      }
      if (data.accessToken && data.user) {
        login(data.accessToken, data.user);
        toast.success(t('registerSuccess'));
        router.push('/dashboard');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : t('registerError');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.08fr_0.92fr]">
      <AuthHero />

      {/* Register form */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f7f8fc] px-4 py-10 sm:px-6">
        <div className="pointer-events-none absolute -top-24 right-0 h-64 w-64 rounded-full bg-blue-200/40 blur-3xl lg:hidden" />
        <div className="relative w-full max-w-md animate-fade-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_60px_rgba(30,41,59,0.12)] sm:p-8">
          <div className="mb-7">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-md">
                <span className="text-base font-black text-white">D</span>
              </div>
              <p className="text-xl font-bold tracking-tight text-slate-950">Deconto</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <Gift size={13} /> {t('trialBadge')}
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950">{t('register')}</h2>
            <p className="mt-2 text-slate-500">{t('registerSubtitle')}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="companyName" className="mb-1.5 block text-sm font-medium text-slate-700">{t('companyName')}</label>
              <div className="relative">
                <Building2 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="companyName"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  required
                  maxLength={200}
                  autoComplete="organization"
                  className="app-input w-full pl-9"
                  placeholder="SC Exemplu SRL"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="mb-1.5 block text-sm font-medium text-slate-700">{t('firstName')}</label>
                <input
                  id="firstName"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  maxLength={100}
                  autoComplete="given-name"
                  className="app-input w-full"
                />
              </div>
              <div>
                <label htmlFor="lastName" className="mb-1.5 block text-sm font-medium text-slate-700">{t('lastName')}</label>
                <input
                  id="lastName"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  maxLength={100}
                  autoComplete="family-name"
                  className="app-input w-full"
                />
              </div>
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">{t('email')}</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="app-input w-full"
                placeholder="email@companie.ro"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">{t('password')}</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                className="app-input w-full"
                placeholder="••••••••"
              />
              <p className="mt-1 text-xs text-slate-400">{t('passwordHint')}</p>
            </div>

            <div>
              <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-medium text-slate-700">{t('confirmPassword')}</label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={MIN_PASSWORD_LENGTH}
                autoComplete="new-password"
                className="app-input w-full"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.32)] transition-all hover:from-blue-700 hover:to-indigo-700 hover:shadow-[0_10px_26px_rgba(37,99,235,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 focus-visible:ring-offset-2 active:translate-y-px disabled:opacity-50 disabled:shadow-none"
            >
              {loading ? t('registering') : t('registerButton')}
              {!loading && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {t('haveAccount')}{' '}
            <Link href="/login" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              {t('loginLink')}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
