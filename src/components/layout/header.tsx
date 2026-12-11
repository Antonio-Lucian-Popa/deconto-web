'use client';

import { useAuth } from '@/hooks/use-auth';
import { Badge } from '@/components/ui/badge';
import type { UserRole } from '@/lib/api-types';
import { Notifications } from '@/components/layout/notifications';
import { UserMenu } from '@/components/layout/user-menu';
import { pageTourFor, startPageTour } from '@/components/onboarding/onboarding-tour';
import { usePathname } from 'next/navigation';
import { CircleHelp } from 'lucide-react';

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Admin',
  MANAGER: 'Manager',
  ACCOUNTANT: 'Contabil',
  EMPLOYEE: 'Angajat',
};

const roleVariants: Record<UserRole, 'default' | 'success' | 'warning' | 'info' | 'gray' | 'danger'> = {
  ADMIN: 'danger',
  MANAGER: 'default',
  ACCOUNTANT: 'success',
  EMPLOYEE: 'gray',
};

export function Header({ title }: { title: string }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const hasGuide = pageTourFor(pathname) != null;
  return (
    <header className="relative z-30 flex min-h-[72px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-bold tracking-tight text-slate-950 sm:text-xl">{title}</h1>
        <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">Control, verificare și raportare într-un singur loc</p>
      </div>
      {user && (
        <div className="flex items-center gap-2 min-w-0 sm:gap-3">
          {hasGuide && (
            <button
              type="button"
              onClick={startPageTour}
              data-tour="page-help"
              title="Ghidul paginii"
              aria-label="Ghidul paginii"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <CircleHelp size={18} />
            </button>
          )}
          <Notifications />
          <Badge variant={roleVariants[user.role]} className="hidden sm:inline-flex">{roleLabels[user.role]}</Badge>
          <UserMenu />
        </div>
      )}
    </header>
  );
}
