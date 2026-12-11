'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiFetch, apiDownload } from '@/lib/api-client';
import type { Car, TripDetail, Report, UserRole } from '@/lib/api-types';
import { DOCUMENT_TYPE_LABELS } from '@/lib/api-types';
import { Header } from '@/components/layout/header';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Lightbox } from '@/components/ui/lightbox';
import { useAuth } from '@/hooks/use-auth';
import { useUsers, userDisplayName } from '@/hooks/use-users';
import { use, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, Check, X, FileText, Download, Send, Image as ImageIcon, ChevronDown, RefreshCw, Pencil, Trash2, Flag } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

function formatRON(amount: number) {
  return new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' }).format(amount);
}

function formatDate(dateStr: string) {
  return new Intl.DateTimeFormat('ro-RO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(dateStr));
}

function expenseDetails(expense: TripDetail['expenses'][number]) {
  if (expense.category === 'COMBUSTIBIL' && expense.fuelLiters != null && expense.fuelPricePerLiter != null) {
    return `${expense.fuelLiters} L x ${formatRON(expense.fuelPricePerLiter)}/L`;
  }
  if (expense.category === 'CAZARE') {
    const parts = [
      expense.accommodationCheckIn ? `Check-in ${formatDate(expense.accommodationCheckIn)}` : null,
      expense.accommodationCheckOut ? `Check-out ${formatDate(expense.accommodationCheckOut)}` : null,
      expense.accommodationNights != null ? `${expense.accommodationNights} nopți` : null,
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  }
  return null;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Activ',
  CLOSED: 'Închis',
  SUBMITTED: 'Trimis',
  APPROVED: 'Aprobat',
  REJECTED: 'Respins',
};
const STATUS_VARIANTS: Record<string, 'success' | 'gray' | 'warning' | 'default' | 'danger'> = {
  ACTIVE: 'success',
  CLOSED: 'gray',
  SUBMITTED: 'warning',
  APPROVED: 'default',
  REJECTED: 'danger',
};
const CATEGORY_LABELS: Record<string, string> = {
  COMBUSTIBIL: 'Combustibil',
  MASA: 'Masă',
  CAZARE: 'Cazare',
  TRANSPORT: 'Transport',
  DIURNA: 'Diurnă',
  ALTELE: 'Altele',
};
const CATEGORY_COLORS: Record<string, string> = {
  COMBUSTIBIL: 'text-amber-600',
  MASA: 'text-emerald-600',
  CAZARE: 'text-blue-600',
  TRANSPORT: 'text-violet-600',
  DIURNA: 'text-pink-600',
  ALTELE: 'text-slate-600',
};

const canApprove: UserRole[] = ['ADMIN', 'MANAGER'];

export default function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();

  const [rejectModal, setRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [generatedReport, setGeneratedReport] = useState<Report | null>(null);
  const [generatedFoaieParcurs, setGeneratedFoaieParcurs] = useState<Report | null>(null);
  const [sendingReport, setSendingReport] = useState(false);
  const [foaieModal, setFoaieModal] = useState(false);
  const [foaieDriverId, setFoaieDriverId] = useState('');
  const [foaieVerificatId, setFoaieVerificatId] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closeForm, setCloseForm] = useState({
    totalKm: '', kmEnd: '', arrivalTime: '', fuelAtArrival: '', kmUrban: '', kmExtraUrban: '',
  });
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteWithExpenses, setDeleteWithExpenses] = useState(true);
  const [expenseToDelete, setExpenseToDelete] = useState<TripDetail['expenses'][number] | null>(null);
  const [editForm, setEditForm] = useState({
    departureLocation: '', destination: '', purpose: '', startDate: '', departureTime: '', endDate: '',
    arrivalTime: '', destArrivalDate: '', destArrivalTime: '', destDepartureDate: '', destDepartureTime: '',
    budget: '', advanceAmount: '', carId: '', kmStart: '', totalKm: '', kmEnd: '', fuelAtDeparture: '', fuelAtArrival: '',
  });

  const { data: trip, isLoading, isError, refetch } = useQuery({
    queryKey: ['trip', id],
    queryFn: () => apiFetch<TripDetail>(`/api/trips/${id}`),
  });

  const { data: users } = useUsers();
  const { data: cars } = useQuery({
    queryKey: ['cars'],
    queryFn: () => apiFetch<Car[]>('/api/cars'),
  });
  const usersMap = new Map((users ?? []).map((u) => [u.id, u]));

  const editMutation = useMutation({
    mutationFn: () => apiFetch<TripDetail>(`/api/trips/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        departureLocation: editForm.departureLocation.trim(),
        destination: editForm.destination.trim(),
        purpose: editForm.purpose.trim() || undefined,
        startDate: new Date(`${editForm.startDate}T12:00:00`).toISOString(),
        departureTime: editForm.departureTime || undefined,
        endDate: editForm.endDate ? new Date(`${editForm.endDate}T12:00:00`).toISOString() : undefined,
        arrivalTime: editForm.arrivalTime || undefined,
        destArrivalDate: editForm.destArrivalDate ? new Date(`${editForm.destArrivalDate}T12:00:00`).toISOString() : null,
        destArrivalTime: editForm.destArrivalTime || null,
        destDepartureDate: editForm.destDepartureDate ? new Date(`${editForm.destDepartureDate}T12:00:00`).toISOString() : null,
        destDepartureTime: editForm.destDepartureTime || null,
        budget: editForm.budget ? Number(editForm.budget) : undefined,
        advanceAmount: editForm.advanceAmount ? Number(editForm.advanceAmount) : null,
        carId: editForm.carId || null,
        kmStart: editForm.kmStart ? Number(editForm.kmStart) : undefined,
        totalKm: editForm.totalKm ? Number(editForm.totalKm) : undefined,
        kmEnd: editForm.kmEnd ? Number(editForm.kmEnd) : undefined,
        fuelAtDeparture: editForm.fuelAtDeparture ? Number(editForm.fuelAtDeparture) : undefined,
        fuelAtArrival: editForm.fuelAtArrival ? Number(editForm.fuelAtArrival) : undefined,
      }),
    }),
    onSuccess: () => {
      toast.success('Decont actualizat');
      setEditOpen(false);
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openEdit() {
    if (!trip) return;
    setEditForm({
      departureLocation: trip.departureLocation,
      destination: trip.destination,
      purpose: trip.purpose ?? '',
      startDate: trip.startDate.slice(0, 10),
      departureTime: trip.departureTime ?? '',
      endDate: trip.endDate?.slice(0, 10) ?? '',
      arrivalTime: trip.arrivalTime ?? '',
      destArrivalDate: trip.destArrivalDate?.slice(0, 10) ?? '',
      destArrivalTime: trip.destArrivalTime ?? '',
      destDepartureDate: trip.destDepartureDate?.slice(0, 10) ?? '',
      destDepartureTime: trip.destDepartureTime ?? '',
      budget: trip.budget != null ? String(trip.budget) : '',
      advanceAmount: trip.advanceAmount != null ? String(trip.advanceAmount) : '',
      carId: trip.carId ?? '',
      kmStart: trip.kmStart != null ? String(trip.kmStart) : '',
      totalKm: trip.totalKm != null ? String(trip.totalKm) : '',
      kmEnd: trip.kmEnd != null ? String(trip.kmEnd) : '',
      fuelAtDeparture: trip.fuelAtDeparture != null ? String(trip.fuelAtDeparture) : '',
      fuelAtArrival: trip.fuelAtArrival != null ? String(trip.fuelAtArrival) : '',
    });
    setEditOpen(true);
  }

  function invalidateTrip() {
    queryClient.invalidateQueries({ queryKey: ['trip', id] });
    queryClient.invalidateQueries({ queryKey: ['trips'] });
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
  }

  const closeMutation = useMutation({
    mutationFn: () => {
      const num = (v: string) => (v.trim() === '' ? undefined : Number(v));
      return apiFetch(`/api/trips/${id}/close`, {
        method: 'POST',
        body: JSON.stringify({
          totalKm: num(closeForm.totalKm),
          kmEnd: num(closeForm.kmEnd),
          kmUrban: num(closeForm.kmUrban),
          kmExtraUrban: num(closeForm.kmExtraUrban),
          fuelAtArrival: num(closeForm.fuelAtArrival),
          arrivalTime: closeForm.arrivalTime || undefined,
        }),
      });
    },
    onSuccess: () => {
      toast.success('Delegație închisă');
      setCloseOpen(false);
      invalidateTrip();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const submitMutation = useMutation({
    mutationFn: () => apiFetch(`/api/trips/${id}/submit`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Decont trimis spre aprobare');
      invalidateTrip();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteTripMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/trips/${id}${deleteWithExpenses ? '?withExpenses=true' : ''}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success(deleteWithExpenses ? 'Decont și cheltuieli șterse' : 'Decont șters');
      invalidateTrip();
      router.push('/deconturi');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId: string) => apiFetch(`/api/expenses/${expenseId}`, { method: 'DELETE' }),
    onSuccess: () => {
      toast.success('Cheltuială ștearsă');
      setExpenseToDelete(null);
      invalidateTrip();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function openClose() {
    setCloseForm({
      totalKm: trip?.totalKm != null ? String(trip.totalKm) : '',
      kmEnd: '',
      arrivalTime: '',
      fuelAtArrival: '',
      kmUrban: '',
      kmExtraUrban: '',
    });
    setCloseOpen(true);
  }

  const approveMutation = useMutation({
    mutationFn: () => apiFetch(`/api/trips/${id}/approve`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Decont aprobat cu succes');
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rejectMutation = useMutation({
    mutationFn: (reason: string) =>
      apiFetch(`/api/trips/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      toast.success('Decont respins');
      setRejectModal(false);
      setRejectReason('');
      queryClient.invalidateQueries({ queryKey: ['trip', id] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      apiFetch<Report & { missingFields?: string[] }>(`/api/reports/trip/${id}`, { method: 'POST' }),
    onSuccess: (report) => {
      toast.success('Ordin de deplasare generat');
      if (report.missingFields?.length) {
        toast.warning(`Au rămas necompletate pe ordin: ${report.missingFields.join(', ')}`, {
          duration: 10000,
        });
      }
      setGeneratedReport(report);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const foaieParcursMutation = useMutation({
    mutationFn: () =>
      apiFetch<Report>(`/api/reports/foaie-parcurs/${id}`, {
        method: 'POST',
        body: JSON.stringify({
          ...(foaieDriverId ? { driverUserId: foaieDriverId } : {}),
          ...(foaieVerificatId ? { verificatUserId: foaieVerificatId } : {}),
          ...(generatedFoaieParcurs ? { replaceReportId: generatedFoaieParcurs.id } : {}),
        }),
      }),
    onSuccess: (report) => {
      toast.success(
        generatedFoaieParcurs ? 'Foaie de parcurs re-generată' : 'Foaie de parcurs generată'
      );
      setGeneratedFoaieParcurs(report);
      setFoaieModal(false);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function openFoaieModal() {
    // Default the driver / "Întocmit" to the employee who logged the delegation.
    setFoaieDriverId(trip?.userId ?? '');
    setFoaieVerificatId('');
    setFoaieModal(true);
  }

  async function handleDownloadReport(reportId: string) {
    try {
      await apiDownload(`/api/reports/${reportId}/download`, `raport-delegatie-${id}.pdf`);
    } catch {
      toast.error('Descărcarea a eșuat');
    }
  }

  async function handleSendReport(reportId: string) {
    setSendingReport(true);
    try {
      await apiFetch(`/api/reports/${reportId}/send`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      toast.success('Raport trimis la contabilitate');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Trimitere eșuată');
    } finally {
      setSendingReport(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col h-full overflow-auto">
        <Header title="Detaliu decont" />
        <div className="app-content space-y-4">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20" />
            ))}
          </div>
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !trip) {
    return (
      <div className="flex h-full flex-col overflow-auto">
        <Header title="Detaliu decont" />
        <div className="app-content">
          <div className="app-panel mx-auto max-w-xl p-6 text-center">
            <h2 className="text-lg font-semibold text-slate-950">Decontul nu a putut fi încărcat</h2>
            <p className="mt-2 text-sm text-slate-600">
              Verifică dacă decontul mai există și încearcă din nou.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button variant="secondary" onClick={() => void refetch()}>
                <RefreshCw size={15} /> Reîncearcă
              </Button>
              <Link href="/deconturi">
                <Button>Înapoi la deconturi</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const byCategory: Record<string, number> = {};
  for (const e of trip.expenses) {
    byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
  }
  const totalExpenses = trip.expenses.reduce((s, e) => s + e.amount, 0);
  const overBudget = trip.budget != null && totalExpenses > trip.budget;
  const tripUser = usersMap.get(trip.userId);
  const canSendToAccounting = user != null && user.role !== 'ACCOUNTANT';
  const canModify = trip.status !== 'APPROVED' && user != null && user.role !== 'ACCOUNTANT';
  const canSubmit = (trip.status === 'CLOSED' || trip.status === 'REJECTED') && user != null && user.role !== 'ACCOUNTANT';

  return (
    <div className="flex flex-col h-full overflow-auto">
      <Header title="Detaliu decont" />
      <div className="app-content space-y-6">
        {/* Breadcrumb + title */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/deconturi" className="text-slate-500 hover:text-slate-950 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <h2 className="text-xl font-bold text-slate-950">{trip.destination}</h2>
          <Badge variant={STATUS_VARIANTS[trip.status] ?? 'gray'}>
            {STATUS_LABELS[trip.status] ?? trip.status}
          </Badge>
          {overBudget && <Badge variant="danger">Buget depășit</Badge>}
          {canModify && (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <Button size="sm" variant="secondary" onClick={openEdit}><Pencil size={14} /> Editează</Button>
              <Button size="sm" variant="secondary" onClick={() => { setDeleteWithExpenses(true); setDeleteOpen(true); }} className="text-red-600 hover:text-red-700">
                <Trash2 size={14} /> Șterge
              </Button>
            </div>
          )}
        </div>

        {trip.rejectionReason && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-red-600">Motivul respingerii</p>
            <p className="mt-1 text-sm text-red-800">{trip.rejectionReason}</p>
          </div>
        )}

        {/* Actions */}
        <div data-tour="trip-actions" className="flex flex-wrap items-center gap-3">
          {/* Workflow: close → submit → approve/reject */}
          {trip.status === 'ACTIVE' && user?.role !== 'ACCOUNTANT' && (
            <Button onClick={openClose}>
              <Flag size={16} /> Închide delegația
            </Button>
          )}
          {canSubmit && (
            <Button onClick={() => submitMutation.mutate()} isLoading={submitMutation.isPending}>
              <Send size={16} /> Trimite spre aprobare
            </Button>
          )}

          {/* Approve / Reject — only MANAGER/ADMIN, only when SUBMITTED */}
          {trip.status === 'SUBMITTED' && user?.role && canApprove.includes(user.role) && (
            <>
              <Button
                onClick={() => approveMutation.mutate()}
                isLoading={approveMutation.isPending}
              >
                <Check size={16} /> Aprobă decont
              </Button>
              <Button
                variant="danger"
                onClick={() => setRejectModal(true)}
                disabled={rejectMutation.isPending}
              >
                <X size={16} /> Respinge
              </Button>
            </>
          )}

          {/* PDF Report */}
          {!generatedReport ? (
            <Button
              variant="secondary"
              onClick={() => reportMutation.mutate()}
              isLoading={reportMutation.isPending}
            >
              <FileText size={16} /> Generează ordin de deplasare
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => handleDownloadReport(generatedReport.id)}
              >
                <Download size={16} /> Descarcă PDF
              </Button>
              {canSendToAccounting && (
                <Button
                  variant="secondary"
                  onClick={() => handleSendReport(generatedReport.id)}
                  isLoading={sendingReport}
                >
                  <Send size={16} /> Trimite la contabilitate
                </Button>
              )}
            </>
          )}

          {/* Foaie de Parcurs — only when car is assigned */}
          {trip.carId && (
            !generatedFoaieParcurs ? (
              <Button
                variant="secondary"
                onClick={openFoaieModal}
              >
                <FileText size={16} /> Foaie de Parcurs
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  onClick={() => handleDownloadReport(generatedFoaieParcurs.id)}
                >
                  <Download size={16} /> Descarcă Foaie Parcurs
                </Button>
                <Button variant="secondary" onClick={openFoaieModal}>
                  <RefreshCw size={16} /> Re-generează
                </Button>
                {canSendToAccounting && (
                  <Button
                    variant="secondary"
                    onClick={() => handleSendReport(generatedFoaieParcurs.id)}
                    isLoading={sendingReport}
                  >
                    <Send size={16} /> Trimite Foaie Parcurs
                  </Button>
                )}
              </>
            )
          )}
        </div>

        {trip.status === 'ACTIVE' && user?.role !== 'ACCOUNTANT' && (
          <p className="-mt-3 text-xs text-slate-500">
            Delegația este încă activă. Închide-o cu kilometrii parcurși ca foaia de parcurs să fie completă, apoi trimite-o spre aprobare.
          </p>
        )}

        {/* Info cards */}
        <div data-tour="trip-info" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'Nr. document', value: trip.tripNumber ?? '—' },
            { label: 'Angajat', value: tripUser ? userDisplayName(tripUser) : '—' },
            { label: 'Plecare din', value: trip.departureLocation },
            { label: 'Destinație', value: trip.destination },
            {
              label: 'Perioadă',
              value: `${formatDate(trip.startDate)}${trip.endDate ? ` — ${formatDate(trip.endDate)}` : ''}`,
            },
            {
              label: 'Ore plecare/sosire',
              value: trip.departureTime || trip.arrivalTime
                ? `${trip.departureTime ?? '—'} → ${trip.arrivalTime ?? '—'}`
                : '—',
            },
            {
              label: 'Kilometri',
              value:
                trip.kmStart != null
                  ? `${trip.kmStart} → ${trip.kmEnd ?? '?'} km`
                  : '—',
            },
            {
              label: 'Km urban / extraurban',
              value:
                trip.kmUrban != null || trip.kmExtraUrban != null
                  ? `${trip.kmUrban ?? 0} / ${trip.kmExtraUrban ?? 0} km`
                  : '—',
            },
            {
              label: 'Combustibil plecare/sosire',
              value:
                trip.fuelAtDeparture != null || trip.fuelAtArrival != null
                  ? `${trip.fuelAtDeparture ?? '—'} L → ${trip.fuelAtArrival ?? '—'} L`
                  : '—',
            },
            {
              label: 'Buget / Total',
              value:
                trip.budget != null
                  ? `${formatRON(trip.budget)} / ${formatRON(totalExpenses)}`
                  : formatRON(totalExpenses),
            },
            {
              label: 'La destinație (sosit → plecat)',
              value:
                trip.destArrivalDate || trip.destDepartureDate
                  ? `${trip.destArrivalDate ? `${formatDate(trip.destArrivalDate)}${trip.destArrivalTime ? ` ${trip.destArrivalTime}` : ''}` : '—'} → ${trip.destDepartureDate ? `${formatDate(trip.destDepartureDate)}${trip.destDepartureTime ? ` ${trip.destDepartureTime}` : ''}` : '—'}`
                  : '—',
            },
            {
              label: 'Avans primit',
              value: trip.advanceAmount != null ? formatRON(trip.advanceAmount) : '—',
            },
          ].map((item) => (
            <div
              key={item.label}
              className="app-card p-4"
            >
              <p className="text-xs text-gray-400 mb-1">{item.label}</p>
              <p className="text-slate-950 font-medium text-sm">{item.value}</p>
            </div>
          ))}
        </div>

        {/* Totals by category */}
        <div data-tour="trip-totals" className="app-panel p-5">
          <h3 className="text-slate-950 font-semibold mb-4">Totaluri pe categorii</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(CATEGORY_LABELS).map(([cat, label]) => {
              const total = byCategory[cat] ?? 0;
              if (total === 0) return null;
              return (
                <div
                  key={cat}
                  className="flex flex-col gap-1 p-3 bg-slate-50 rounded-lg border border-slate-100"
                >
                  <span className={`text-xs font-medium ${CATEGORY_COLORS[cat]}`}>{label}</span>
                  <span className="text-slate-950 font-bold text-sm">{formatRON(total)}</span>
                </div>
              );
            })}
            <div className="flex flex-col gap-1 p-3 bg-blue-50 border border-blue-100 rounded-lg">
              <span className="text-xs font-medium text-blue-700">Total</span>
              <span className="text-slate-950 font-bold text-sm">{formatRON(totalExpenses)}</span>
            </div>
          </div>
        </div>

        {/* Expenses table with receipt thumbnails */}
        <div data-tour="trip-expenses" className="app-panel overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-slate-950 font-semibold">
              Cheltuieli ({trip.expenses.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="app-table">
              <thead>
                <tr>
                  {['Data', 'Categorie', 'Comerciant', 'Detalii', 'Note', 'Sumă', 'Bon', ...(canModify ? [''] : [])].map((h) => (
                    <th key={h || 'actions'}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {trip.expenses.length === 0 ? (
                  <tr>
                    <td colSpan={canModify ? 8 : 7} className="text-center text-gray-500 py-12 text-sm">
                      Nicio cheltuială înregistrată
                    </td>
                  </tr>
                ) : (
                  trip.expenses.map((expense) => (
                    <tr
                      key={expense.id}
                      className="transition-colors"
                    >
                      <td className="px-4 py-3 text-slate-600 text-sm whitespace-nowrap">
                        {formatDate(expense.date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-sm font-medium ${
                            CATEGORY_COLORS[expense.category] ?? 'text-gray-400'
                          }`}
                        >
                          {CATEGORY_LABELS[expense.category] ?? expense.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-950 text-sm">{expense.merchant ?? '—'}</p>
                        {expense.merchantCif && (
                          <p className="text-gray-500 text-xs">CIF: {expense.merchantCif}</p>
                        )}
                        {(expense.documentType || expense.documentNumber) && (
                          <p className="text-gray-500 text-xs">
                            {expense.documentType ? DOCUMENT_TYPE_LABELS[expense.documentType] : 'Nr.'}
                            {expense.documentNumber ? ` ${expense.documentNumber}` : ''}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-sm max-w-56">
                        <p>{expenseDetails(expense) ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-sm max-w-48">
                        <p className="truncate">{expense.notes ?? '—'}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-slate-950 text-sm font-medium">
                          {formatRON(expense.amount)}
                        </span>
                        {expense.currency !== 'RON' && (
                          <span className="text-gray-500 text-xs ml-1">{expense.currency}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {expense.imageUrl ? (
                          <button
                            onClick={() => setLightboxSrc(expense.imageUrl!)}
                            className="group relative flex-shrink-0"
                            title="Click pentru a mări"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={expense.imageUrl}
                              alt="Bon"
                              className="w-12 h-12 object-cover rounded-lg border border-slate-200 group-hover:border-blue-500 transition-colors"
                            />
                            <div className="absolute inset-0 rounded-lg bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ImageIcon size={14} className="text-white" />
                            </div>
                          </button>
                        ) : (
                          <span className="text-gray-600 text-xs">—</span>
                        )}
                      </td>
                      {canModify && (
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => setExpenseToDelete(expense)}
                            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            title="Șterge cheltuiala"
                            aria-label="Șterge cheltuiala"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editează decontul" size="lg">
        <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); editMutation.mutate(); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Plecare din *</label><input required className="app-input w-full" value={editForm.departureLocation} onChange={(e) => setEditForm({ ...editForm, departureLocation: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Destinație *</label><input required className="app-input w-full" value={editForm.destination} onChange={(e) => setEditForm({ ...editForm, destination: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="mb-1.5 block text-sm font-semibold text-slate-700">Scopul deplasării</label><input className="app-input w-full" value={editForm.purpose} onChange={(e) => setEditForm({ ...editForm, purpose: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Data plecării *</label><input required type="date" className="app-input w-full" value={editForm.startDate} onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Ora plecării</label><input type="time" className="app-input w-full" value={editForm.departureTime} onChange={(e) => setEditForm({ ...editForm, departureTime: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Data întoarcerii</label><input type="date" min={editForm.startDate} className="app-input w-full" value={editForm.endDate} onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Ora sosirii</label><input type="time" className="app-input w-full" value={editForm.arrivalTime} onChange={(e) => setEditForm({ ...editForm, arrivalTime: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Sosit la destinație (data)</label><input type="date" className="app-input w-full" value={editForm.destArrivalDate} onChange={(e) => setEditForm({ ...editForm, destArrivalDate: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Sosit la destinație (ora)</label><input type="time" className="app-input w-full" value={editForm.destArrivalTime} onChange={(e) => setEditForm({ ...editForm, destArrivalTime: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Plecat de la destinație (data)</label><input type="date" className="app-input w-full" value={editForm.destDepartureDate} onChange={(e) => setEditForm({ ...editForm, destDepartureDate: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Plecat de la destinație (ora)</label><input type="time" className="app-input w-full" value={editForm.destDepartureTime} onChange={(e) => setEditForm({ ...editForm, destDepartureTime: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Buget (RON)</label><input type="number" min="0.01" step="0.01" className="app-input w-full" value={editForm.budget} onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Avans primit (RON)</label><input type="number" min="0" step="0.01" className="app-input w-full" value={editForm.advanceAmount} onChange={(e) => setEditForm({ ...editForm, advanceAmount: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Vehicul *</label><select required className="app-select w-full" value={editForm.carId} onChange={(e) => setEditForm({ ...editForm, carId: e.target.value })}><option value="">Selectează vehiculul</option>{(cars ?? []).map((car) => <option key={car.id} value={car.id}>{car.plateNumber} — {car.make} {car.model}</option>)}</select></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km plecare</label><input type="number" min="0" className="app-input w-full" value={editForm.kmStart} onChange={(e) => setEditForm({ ...editForm, kmStart: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km parcurși</label><input type="number" min="1" className="app-input w-full" value={editForm.totalKm} onChange={(e) => setEditForm({ ...editForm, totalKm: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km sosire</label><input type="number" min="0" className="app-input w-full" value={editForm.kmEnd} onChange={(e) => setEditForm({ ...editForm, kmEnd: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Combustibil plecare (l)</label><input type="number" min="0" step="0.01" className="app-input w-full" value={editForm.fuelAtDeparture} onChange={(e) => setEditForm({ ...editForm, fuelAtDeparture: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Combustibil sosire (l)</label><input type="number" min="0" step="0.01" className="app-input w-full" value={editForm.fuelAtArrival} onChange={(e) => setEditForm({ ...editForm, fuelAtArrival: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={() => setEditOpen(false)}>Anulează</Button>
            <Button type="submit" isLoading={editMutation.isPending}>Salvează modificările</Button>
          </div>
        </form>
      </Modal>

      {/* Foaie de parcurs — choose attributed employees before generating */}
      <Modal
        open={foaieModal}
        onClose={() => setFoaieModal(false)}
        title={generatedFoaieParcurs ? 'Re-generează foaia de parcurs' : 'Generează foaie de parcurs'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-gray-400 text-sm">
            Alege angajatul care apare pe foaie ca{' '}
            <span className="font-medium text-slate-950">Conducător auto / Întocmit</span>.
            Implicit este angajatul delegației, dar poți atribui pe altcineva.
            {generatedFoaieParcurs && ' Foaia existentă va fi înlocuită.'}
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Conducător auto / Întocmit de
            </label>
            <div className="relative">
              <select
                value={foaieDriverId}
                onChange={(e) => setFoaieDriverId(e.target.value)}
                className="app-select w-full"
              >
                {users?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {userDisplayName(u)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">
              Verificat de (opțional)
            </label>
            <div className="relative">
              <select
                value={foaieVerificatId}
                onChange={(e) => setFoaieVerificatId(e.target.value)}
                className="app-select w-full"
              >
                <option value="">Implicit (administrator)</option>
                {users?.map((u) => (
                  <option key={u.id} value={u.id}>
                    {userDisplayName(u)}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setFoaieModal(false)}>
              Anulează
            </Button>
            <Button
              onClick={() => foaieParcursMutation.mutate()}
              isLoading={foaieParcursMutation.isPending}
            >
              {generatedFoaieParcurs ? (
                <><RefreshCw size={16} /> Re-generează</>
              ) : (
                <><FileText size={16} /> Generează</>
              )}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Reject modal */}
      <Modal
        open={rejectModal}
        onClose={() => setRejectModal(false)}
        title="Respinge decont"
      >
        <div className="space-y-4">
          <p className="text-gray-400 text-sm">
            Introdu motivul respingerii. Acesta va fi vizibil angajatului.
          </p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Ex: Lipsesc bonurile pentru cazare..."
            rows={4}
            className="app-input w-full resize-none"
          />
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setRejectModal(false)}>
              Anulează
            </Button>
            <Button
              variant="danger"
              disabled={!rejectReason.trim()}
              isLoading={rejectMutation.isPending}
              onClick={() => rejectMutation.mutate(rejectReason)}
            >
              Respinge decont
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={closeOpen} onClose={() => setCloseOpen(false)} title="Închide delegația" size="md">
        <form
          className="space-y-4"
          onSubmit={(event) => { event.preventDefault(); closeMutation.mutate(); }}
        >
          <p className="text-sm text-slate-500">
            Completează <b>km parcurși</b> sau <b>kilometrajul la sosire</b>
            {trip.kmStart != null ? ` (la plecare: ${trip.kmStart} km)` : ''}. Celălalt se calculează automat.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km parcurși</label><input type="number" min={1} className="app-input w-full" value={closeForm.totalKm} onChange={(e) => setCloseForm({ ...closeForm, totalKm: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Kilometraj la sosire</label><input type="number" min={0} className="app-input w-full" value={closeForm.kmEnd} onChange={(e) => setCloseForm({ ...closeForm, kmEnd: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Ora sosirii</label><input type="time" className="app-input w-full" value={closeForm.arrivalTime} onChange={(e) => setCloseForm({ ...closeForm, arrivalTime: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Combustibil la sosire (l)</label><input type="number" min={0} step="0.1" className="app-input w-full" value={closeForm.fuelAtArrival} onChange={(e) => setCloseForm({ ...closeForm, fuelAtArrival: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km urban</label><input type="number" min={0} className="app-input w-full" value={closeForm.kmUrban} onChange={(e) => setCloseForm({ ...closeForm, kmUrban: e.target.value })} /></div>
            <div><label className="mb-1.5 block text-sm font-semibold text-slate-700">Km extraurban</label><input type="number" min={0} className="app-input w-full" value={closeForm.kmExtraUrban} onChange={(e) => setCloseForm({ ...closeForm, kmExtraUrban: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setCloseOpen(false)}>Anulează</Button>
            <Button
              type="submit"
              isLoading={closeMutation.isPending}
              disabled={!closeForm.totalKm.trim() && !closeForm.kmEnd.trim() && trip.totalKm == null}
            >
              Închide delegația
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Șterge decontul" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Ștergi decontul <b>{trip.destination}</b>{trip.tripNumber ? ` (${trip.tripNumber})` : ''}? Acțiunea nu poate fi anulată.
          </p>
          {trip.expenses.length > 0 && (
            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-sm text-slate-700">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={deleteWithExpenses}
                onChange={(e) => setDeleteWithExpenses(e.target.checked)}
              />
              <span>
                Șterge și {trip.expenses.length === 1 ? 'cheltuiala' : <>cele <b>{trip.expenses.length}</b> cheltuieli</>} ({formatRON(totalExpenses)})
                <span className="block text-xs text-slate-500">Dacă debifezi, cheltuielile rămân în registru, fără decont asociat.</span>
              </span>
            </label>
          )}
          <div className="flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Anulează</Button>
            <Button variant="danger" isLoading={deleteTripMutation.isPending} onClick={() => deleteTripMutation.mutate()}>
              <Trash2 size={15} /> Șterge
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={expenseToDelete != null} onClose={() => setExpenseToDelete(null)} title="Șterge cheltuiala" size="sm">
        {expenseToDelete && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Ștergi cheltuiala <b>{expenseToDelete.merchant ?? CATEGORY_LABELS[expenseToDelete.category] ?? expenseToDelete.category}</b> din {formatDate(expenseToDelete.date)}, de <b>{formatRON(expenseToDelete.amount)}</b>?
            </p>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setExpenseToDelete(null)}>Anulează</Button>
              <Button variant="danger" isLoading={deleteExpenseMutation.isPending} onClick={() => deleteExpenseMutation.mutate(expenseToDelete.id)}>
                <Trash2 size={15} /> Șterge
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Lightbox for receipt images */}
      {lightboxSrc && (
        <Lightbox src={lightboxSrc} onClose={() => setLightboxSrc(null)} />
      )}
    </div>
  );
}
