'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Check, ChevronsUpDown, Loader2 } from 'lucide-react';
import { clsx } from 'clsx';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';
import { apiFetch, getAccessToken } from '@/lib/api-client';
import { getAppPath } from '@/lib/api-url';
import type { MyCompany, User, UserRole } from '@/lib/api-types';

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  ACCOUNTANT: 'Contabil',
  EMPLOYEE: 'Angajat',
};

export function useMyCompanies() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['my-companies', user?.id],
    queryFn: () => apiFetch<MyCompany[]>('/api/auth/my-companies'),
    enabled: !!user,
    staleTime: 5 * 60 * 1000,
  });
}

async function switchCompany(companyId: string) {
  const token = getAccessToken();
  const res = await fetch(getAppPath('/session/auth/switch-company'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ companyId }),
  });
  const data = await res.json().catch(() => ({})) as { user?: User; message?: string };
  if (!res.ok || !data.user) throw new Error(data.message ?? 'Nu am putut schimba compania.');
  return data.user;
}

interface CompanySwitcherProps {
  /** `dark` for the sidebar, `light` for pages on a light background. */
  variant?: 'dark' | 'light';
  className?: string;
}

export function CompanySwitcher({ variant = 'dark', className }: CompanySwitcherProps) {
  const { user } = useAuth();
  const { data: companies } = useMyCompanies();
  const [open, setOpen] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user || !companies || companies.length === 0) return null;

  const current = companies.find((c) => c.companyId === user.companyId);
  const canSwitch = companies.length > 1;
  const dark = variant === 'dark';

  async function handleSelect(companyId: string) {
    if (companyId === user?.companyId) {
      setOpen(false);
      return;
    }
    setSwitchingTo(companyId);
    try {
      const nextUser = await switchCompany(companyId);
      // Full reload: every cached query belongs to the previous company, and
      // the role (and therefore the allowed pages) may differ in the new one.
      window.location.href = getAppPath(nextUser.role === 'EMPLOYEE' ? '/mobile-only' : '/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Nu am putut schimba compania.');
      setSwitchingTo(null);
    }
  }

  return (
    <div className={clsx('relative', className)} ref={ref} data-tour="company-switcher">
      <button
        type="button"
        onClick={() => canSwitch && setOpen((v) => !v)}
        disabled={!canSwitch}
        aria-haspopup={canSwitch ? 'listbox' : undefined}
        aria-expanded={canSwitch ? open : undefined}
        className={clsx(
          'flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors',
          dark
            ? 'border-white/10 bg-white/[0.06] text-white'
            : 'border-slate-200 bg-white text-slate-900 shadow-sm',
          canSwitch && (dark ? 'hover:bg-white/[0.1]' : 'hover:bg-slate-50'),
          !canSwitch && 'cursor-default'
        )}
      >
        <span
          className={clsx(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            dark ? 'bg-blue-500/20 text-blue-200' : 'bg-blue-50 text-blue-600'
          )}
        >
          <Building2 size={16} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={clsx('block text-[10px] font-bold uppercase tracking-[0.12em]', dark ? 'text-blue-200/45' : 'text-slate-400')}>
            Compania activă
          </span>
          <span className="block truncate text-sm font-semibold">{current?.companyName ?? '—'}</span>
        </span>
        {canSwitch && (
          <ChevronsUpDown size={15} className={dark ? 'text-blue-200/50' : 'text-slate-400'} />
        )}
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.25)]"
        >
          {companies.map((company) => {
            const active = company.companyId === user.companyId;
            const loading = switchingTo === company.companyId;
            return (
              <button
                key={company.companyId}
                type="button"
                role="option"
                aria-selected={active}
                disabled={switchingTo !== null}
                onClick={() => void handleSelect(company.companyId)}
                className={clsx(
                  'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors disabled:opacity-60',
                  active ? 'bg-blue-50' : 'hover:bg-slate-50'
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{company.companyName}</span>
                  <span className="block text-xs text-slate-500">{roleLabels[company.role]}</span>
                </span>
                {loading ? (
                  <Loader2 size={15} className="animate-spin text-blue-600" />
                ) : (
                  active && <Check size={15} className="text-blue-600" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
