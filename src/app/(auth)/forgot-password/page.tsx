'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/api-url';
import { AuthShell, authButtonClass } from '@/components/auth/auth-shell';

export default function ForgotPasswordPage() {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.status === 429) throw new Error(t('tooManyRequests'));
      if (!res.ok) throw new Error(t('forgotError'));
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('forgotError'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      {sent ? (
        <div>
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <MailCheck size={22} />
          </span>
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">{t('forgotSentTitle')}</h2>
          <p className="mt-2 text-slate-500">{t('forgotSentText', { email: email.trim() })}</p>
          <p className="mt-4 text-sm text-slate-400">{t('forgotSentHint')}</p>
        </div>
      ) : (
        <>
          <div className="mb-7">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">{t('forgotTitle')}</h2>
            <p className="mt-2 text-slate-500">{t('forgotSubtitle')}</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">{t('email')}</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus
                className="app-input w-full"
                placeholder="email@companie.ro"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">{error}</p>
            )}
            <button type="submit" disabled={loading} className={authButtonClass}>
              {loading ? t('forgotSending') : t('forgotButton')}
            </button>
          </form>
        </>
      )}

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 hover:underline">
          <ArrowLeft size={14} /> {t('backToLogin')}
        </Link>
      </p>
    </AuthShell>
  );
}
