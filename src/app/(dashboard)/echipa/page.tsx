'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { apiFetch } from '@/lib/api-client';
import type { User, UserRole } from '@/lib/api-types';
import { Header } from '@/components/layout/header';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { Plus, Users, Pencil, Trash2, MailCheck, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { userDisplayName } from '@/hooks/use-users';

// Role as picked in the UI: an admin is either the master admin (manages
// other admins) or a simple admin (everything else an admin can do).
type RoleChoice = 'ADMIN_MASTER' | 'ADMIN_SIMPLE' | 'MANAGER' | 'ACCOUNTANT' | 'EMPLOYEE';

const ROLE_CHOICE_LABELS: Record<RoleChoice, string> = {
  ADMIN_MASTER: 'Admin principal',
  ADMIN_SIMPLE: 'Admin simplu',
  MANAGER: 'Manager',
  ACCOUNTANT: 'Contabil',
  EMPLOYEE: 'Angajat',
};

function roleChoiceOf(u: Pick<User, 'role' | 'adminType'>): RoleChoice {
  if (u.role === 'ADMIN') return u.adminType === 'SIMPLE' ? 'ADMIN_SIMPLE' : 'ADMIN_MASTER';
  return u.role;
}

function splitRoleChoice(choice: RoleChoice): { role: UserRole; adminType?: 'MASTER' | 'SIMPLE' } {
  if (choice === 'ADMIN_MASTER') return { role: 'ADMIN', adminType: 'MASTER' };
  if (choice === 'ADMIN_SIMPLE') return { role: 'ADMIN', adminType: 'SIMPLE' };
  return { role: choice };
}

const ROLE_VARIANTS: Record<UserRole, 'danger' | 'default' | 'success' | 'gray'> = {
  ADMIN: 'danger',
  MANAGER: 'default',
  ACCOUNTANT: 'success',
  EMPLOYEE: 'gray',
};

interface InviteResult {
  user: User;
  /** true when the email already had an active account and was added directly. */
  instant: boolean;
}

export default function EchipaPage() {
  const t = useTranslations('team');
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [inviteRole, setInviteRole] = useState<RoleChoice>('EMPLOYEE');
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editJobTitle, setEditJobTitle] = useState('');
  const [editIdDocument, setEditIdDocument] = useState('');
  const [editRole, setEditRole] = useState<RoleChoice>('EMPLOYEE');
  const [editIsActive, setEditIsActive] = useState(true);

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => apiFetch<User[]>('/api/users/'),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiFetch<InviteResult>('/api/users/invite', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          firstName: inviteFirstName || undefined,
          lastName: inviteLastName || undefined,
          ...splitRoleChoice(inviteRole),
        }),
      }),
    onSuccess: (data) => {
      toast.success(data.instant ? 'Utilizator adăugat în echipă' : 'Invitație trimisă pe email');
      setInviteResult(data);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingUser) throw new Error('Utilizator lipsă');
      return apiFetch<User>(`/api/users/${editingUser.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          firstName: editFirstName.trim() || null,
          lastName: editLastName.trim() || null,
          jobTitle: editJobTitle.trim() || null,
          idDocument: editIdDocument.trim() || null,
          // Admins cannot change their own role or admin type.
          ...(editingUser.id === currentUser?.id
            ? {}
            : splitRoleChoice(editRole)),
          isActive: editIsActive,
        }),
      });
    },
    onSuccess: () => {
      toast.success('Utilizator actualizat');
      setEditingUser(null);
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) =>
      apiFetch<void>(`/api/users/${userId}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Utilizator șters');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function handleCloseInvite() {
    setShowInvite(false);
    setInviteResult(null);
    setInviteEmail('');
    setInviteFirstName('');
    setInviteLastName('');
    setInviteRole('EMPLOYEE');
  }

  const isAdmin = currentUser?.role === 'ADMIN';
  const isMasterAdmin = isAdmin && currentUser?.adminType !== 'SIMPLE';
  // Only the master admin may edit or remove other admins.
  const canManage = (u: User) => isAdmin && (u.role !== 'ADMIN' || isMasterAdmin);

  function openEditModal(user: User) {
    setEditingUser(user);
    setEditFirstName(user.firstName ?? '');
    setEditLastName(user.lastName ?? '');
    setEditJobTitle(user.jobTitle ?? '');
    setEditIdDocument(user.idDocument ?? '');
    setEditRole(roleChoiceOf(user));
    setEditIsActive(user.isActive !== false);
  }

  function handleDeleteUser(user: User) {
    if (user.id === currentUser?.id) {
      toast.error('Nu poți șterge propriul cont');
      return;
    }
    const label = userDisplayName(user);
    if (!window.confirm(`Ștergi utilizatorul ${label}? Contul va fi dezactivat.`)) return;
    deleteMutation.mutate(user.id);
  }

  return (
    <div className="flex flex-col h-full overflow-auto">
      <Header title={t('title')} />
      <div className="app-content space-y-6">
        {/* Action bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 text-gray-400 text-sm">
            <Users size={16} />
            {!isLoading && (
              <span>
                <span className="text-white font-semibold">{users?.length ?? 0}</span> utilizatori
              </span>
            )}
          </div>
          {isAdmin && (
            <Button data-tour="team-invite" onClick={() => setShowInvite(true)} className="w-full sm:w-auto justify-center">
              <Plus size={16} /> {t('inviteUser')}
            </Button>
          )}
        </div>

        {/* Users table */}
        <div className="hidden md:block app-panel overflow-hidden">
          <div data-tour="team-table" className="overflow-x-auto">
            <table className="app-table">
              <thead>
                <tr>
                  {['Utilizator', t('role'), t('status'), 'Înregistrat', ...(isAdmin ? ['Acțiuni'] : [])].map((h) => (
                    <th key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: isAdmin ? 5 : 4 }).map((_, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-5 w-full" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : users?.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 5 : 4} className="text-center text-gray-500 py-12 text-sm">
                      Nu există utilizatori
                    </td>
                  </tr>
                ) : (
                  users?.map((u) => (
                    <tr
                      key={u.id}
                      className={`transition-colors ${
                        u.id === currentUser?.id ? 'bg-blue-600/5' : ''
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                            <span className="text-white text-xs font-medium">
                              {(u.firstName ?? u.email).charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-white text-sm font-medium">
                              {userDisplayName(u)}
                              {u.id === currentUser?.id && (
                                <span className="ml-2 text-xs font-semibold text-blue-600">(tu)</span>
                              )}
                            </p>
                            <p className="text-gray-400 text-xs">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ROLE_VARIANTS[u.role]}>
                          {ROLE_CHOICE_LABELS[roleChoiceOf(u)]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive !== false ? 'success' : 'danger'}>
                          {u.isActive !== false ? t('active') : t('inactive')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-sm">
                        {new Intl.DateTimeFormat('ro-RO').format(new Date(u.createdAt))}
                      </td>
                      {isAdmin && (
                        <td className="px-4 py-3">
                          {canManage(u) && (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openEditModal(u)}
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-gray-300 hover:bg-white/10 hover:text-white"
                              title="Editează"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u)}
                              disabled={u.id === currentUser?.id || deleteMutation.isPending}
                              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-red-300 hover:bg-red-500/10 hover:text-red-200 disabled:opacity-40 disabled:cursor-not-allowed"
                              title="Șterge"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="md:hidden space-y-3">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="app-card p-4 space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-8 w-1/2" />
              </div>
            ))
          ) : users?.length === 0 ? (
            <div className="app-card p-8 text-center text-gray-500 text-sm">
              Nu există utilizatori
            </div>
          ) : (
            users?.map((u) => (
              <div
                key={u.id}
                className={`app-card p-4 space-y-4 ${
                  u.id === currentUser?.id ? 'bg-blue-600/5 border-blue-500/20' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-white text-sm font-medium">
                      {(u.firstName ?? u.email).charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm font-medium truncate">
                      {userDisplayName(u)}
                      {u.id === currentUser?.id && (
                        <span className="ml-2 text-xs font-semibold text-blue-600">(tu)</span>
                      )}
                    </p>
                    <p className="text-gray-400 text-xs truncate">{u.email}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-gray-500 mb-1">Rol</p>
                    <Badge variant={ROLE_VARIANTS[u.role]}>{ROLE_CHOICE_LABELS[roleChoiceOf(u)]}</Badge>
                  </div>
                  <div>
                    <p className="text-gray-500 mb-1">Status</p>
                    <Badge variant={u.isActive !== false ? 'success' : 'danger'}>
                      {u.isActive !== false ? t('active') : t('inactive')}
                    </Badge>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-500 mb-1">Înregistrat</p>
                    <p className="text-gray-300">{new Intl.DateTimeFormat('ro-RO').format(new Date(u.createdAt))}</p>
                  </div>
                </div>
                {canManage(u) && (
                  <div className="flex gap-2 pt-1">
                    <Button variant="secondary" size="sm" className="flex-1 justify-center" onClick={() => openEditModal(u)}>
                      <Pencil size={14} /> Editează
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      className="flex-1 justify-center"
                      onClick={() => handleDeleteUser(u)}
                      disabled={u.id === currentUser?.id || deleteMutation.isPending}
                    >
                      <Trash2 size={14} /> Șterge
                    </Button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Invite modal */}
      <Modal
        open={showInvite}
        onClose={handleCloseInvite}
        title={inviteResult ? (inviteResult.instant ? 'Utilizator adăugat' : 'Invitație trimisă') : t('inviteUser')}
        size="sm"
      >
        {inviteResult ? (
          <div className="space-y-4">
            <div className="flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                {inviteResult.instant ? <UserCheck size={18} /> : <MailCheck size={18} />}
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-emerald-800">
                  {userDisplayName(inviteResult.user)}
                </p>
                <p className="truncate text-emerald-700/80">{inviteResult.user.email}</p>
              </div>
            </div>
            <p className="text-sm leading-6 text-slate-600">
              {inviteResult.instant
                ? 'Această persoană avea deja un cont Deconto, așa că a fost adăugată direct în echipă. Se poate autentifica cu parola existentă și poate alege compania din aplicație.'
                : 'Am trimis un email cu linkul de activare. Persoana își setează singură parola din link, care este valabil 7 zile.'}
            </p>
            <div className="flex justify-end">
              <Button onClick={handleCloseInvite}>Închide</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Prenume"
                value={inviteFirstName}
                onChange={(e) => setInviteFirstName(e.target.value)}
                placeholder="Ion"
              />
              <Input
                label="Nume"
                value={inviteLastName}
                onChange={(e) => setInviteLastName(e.target.value)}
                placeholder="Popescu"
              />
            </div>
            <Input
              label="Email *"
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="email@companie.ro"
            />
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">{t('role')}</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as RoleChoice)}
                className="app-select w-full"
              >
                <option value="EMPLOYEE">Angajat</option>
                <option value="MANAGER">Manager</option>
                <option value="ACCOUNTANT">Contabil</option>
                {isMasterAdmin && <option value="ADMIN_SIMPLE">Admin simplu</option>}
                {isMasterAdmin && <option value="ADMIN_MASTER">Admin principal</option>}
              </select>
              <RoleHint choice={inviteRole} />
            </div>
            <div className="flex justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={handleCloseInvite}>Anulează</Button>
              <Button
                onClick={() => inviteMutation.mutate()}
                isLoading={inviteMutation.isPending}
                disabled={!inviteEmail.trim()}
              >
                Invită utilizator
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={editingUser != null}
        onClose={() => setEditingUser(null)}
        title="Editează utilizator"
        size="sm"
      >
        {editingUser && (
          <div className="space-y-4">
            <div className="p-3 bg-white/5 border border-white/10 rounded-lg">
              <p className="text-white text-sm font-medium truncate">{editingUser.email}</p>
              {editingUser.id === currentUser?.id && (
                <p className="mt-1 text-xs font-medium text-blue-600">Acesta este contul tău.</p>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Prenume"
                value={editFirstName}
                onChange={(e) => setEditFirstName(e.target.value)}
                placeholder="Ion"
              />
              <Input
                label="Nume"
                value={editLastName}
                onChange={(e) => setEditLastName(e.target.value)}
                placeholder="Popescu"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Funcția"
                value={editJobTitle}
                onChange={(e) => setEditJobTitle(e.target.value)}
                placeholder="Șofer"
              />
              <Input
                label="Act de identitate"
                value={editIdDocument}
                onChange={(e) => setEditIdDocument(e.target.value)}
                placeholder="CI seria AB nr. 123456"
              />
            </div>
            <p className="-mt-2 text-xs text-gray-500">
              Funcția și actul de identitate apar pe ordinul de deplasare (delegație).
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Rol</label>
              <select
                value={editRole}
                onChange={(e) => setEditRole(e.target.value as RoleChoice)}
                disabled={editingUser.id === currentUser?.id}
                className="app-select w-full"
              >
                {(isMasterAdmin || editRole === 'ADMIN_MASTER') && <option value="ADMIN_MASTER">Admin principal</option>}
                {(isMasterAdmin || editRole === 'ADMIN_SIMPLE') && <option value="ADMIN_SIMPLE">Admin simplu</option>}
                <option value="MANAGER">Manager</option>
                <option value="ACCOUNTANT">Contabil</option>
                <option value="EMPLOYEE">Angajat</option>
              </select>
              <RoleHint choice={editRole} />
            </div>
            <label className="flex items-center justify-between gap-3 p-3 bg-white/[0.055] border border-white/10 rounded-lg">
              <span>
                <span className="block text-sm font-medium text-gray-200">Cont activ</span>
                <span className="block text-xs text-gray-500">Utilizatorul poate intra în aplicație.</span>
              </span>
              <input
                type="checkbox"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                disabled={editingUser.id === currentUser?.id}
                className="h-5 w-5 accent-blue-600 disabled:opacity-40"
              />
            </label>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={() => setEditingUser(null)} className="justify-center">
                Anulează
              </Button>
              <Button
                onClick={() => updateMutation.mutate()}
                isLoading={updateMutation.isPending}
                className="justify-center"
              >
                Salvează
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const ROLE_HINTS: Record<RoleChoice, string> = {
  ADMIN_MASTER: 'Acces complet, inclusiv adăugarea, modificarea și ștergerea altor admini.',
  ADMIN_SIMPLE: 'Gestionează echipa, flota, delegațiile și setările firmei, dar nu poate modifica alți admini.',
  MANAGER: 'Vede toate delegațiile și cheltuielile și aprobă sau respinge deconturi.',
  ACCOUNTANT: 'Vede datele firmei și generează rapoarte și documente, fără să modifice.',
  EMPLOYEE: 'Își gestionează doar propriile delegații și cheltuieli.',
};

function RoleHint({ choice }: { choice: RoleChoice }) {
  return <p className="mt-1.5 text-xs text-gray-500">{ROLE_HINTS[choice]}</p>;
}
