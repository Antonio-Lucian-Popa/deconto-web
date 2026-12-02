'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/api-url';
import { AuthShell, authButtonClass } from '@/components/auth/auth-shell';

const MIN_PASSWORD_LENGTH = 8;

function ResetPasswordForm() {
  const t = useTranslations('auth');
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) return setError(t('passwordTooShort'));
    if (password !== confirmPassword) return setError(t('passwordMismatch'));
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      if (res.status === 429) throw new Error(t('tooManyRequests'));
      if (!res.ok) throw new Error(t('resetInvalidLink'));
      toast.success(t('resetSuccess'));
      router.push('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('resetInvalidLink'));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-950">{t('resetTitle')}</h2>
        <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{t('resetInvalidLink')}</p>
        <Link href="/forgot-password" className={`${authButtonClass} mt-6`}>{t('resetRequestNew')}</Link>
      </div>
    );
  }

  return (
    <>
      <div className="mb-7">
        <h2 className="text-2xl font-bold tracking-tight text-slate-950">{t('resetTitle')}</h2>
        <p className="mt-2 text-slate-500">{t('resetSubtitle')}</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">{t('newPassword')}</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            autoFocus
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
          <div role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {error}
            {error === t('resetInvalidLink') && (
              <>{' '}<Link href="/forgot-password" className="font-semibold underline">{t('resetRequestNew')}</Link></>
            )}
          </div>
        )}
        <button type="submit" disabled={loading} className={authButtonClass}>
          {loading ? t('resetSaving') : t('resetButton')}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  const t = useTranslations('auth');
  return (
    <AuthShell>
      <Suspense fallback={null}>
        <ResetPasswordForm />
      </Suspense>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 hover:underline">
          <ArrowLeft size={14} /> {t('backToLogin')}
        </Link>
      </p>
    </AuthShell>
  );
}
