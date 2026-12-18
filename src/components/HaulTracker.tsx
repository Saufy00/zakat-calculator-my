import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react'
import type { Locale } from '../data/i18n'
import {
  evaluateHaul,
  LUNAR_YEAR_DAYS,
  type BalanceSnapshot,
} from '../engine/haul'
import type { SavingsMethod } from '../engine/types'

const STORAGE_KEY = 'zakat_haul_tracker_v1'

interface StoredHaulState {
  startDateIso: string
  snapshots: BalanceSnapshot[]
}

function loadHaulState(): StoredHaulState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return { startDateIso: '', snapshots: [] }
    const parsed = JSON.parse(raw) as Partial<StoredHaulState>
    return {
      startDateIso: typeof parsed.startDateIso === 'string' ? parsed.startDateIso : '',
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    }
  } catch {
    return { startDateIso: '', snapshots: [] }
  }
}

function formatRm(val: number): string {
  return new Intl.NumberFormat('ms-MY', {
    style: 'currency',
    currency: 'MYR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val)
}

export function HaulTracker({
  locale,
  nisabRm,
  savingsMethod,
  onApplyBalance,
}: {
  locale: Locale
  nisabRm: number
  savingsMethod: SavingsMethod
  onApplyBalance: (balanceRm: number) => void
}) {
  const initial = useMemo(loadHaulState, [])
  const [startDateIso, setStartDateIso] = useState(initial.startDateIso)
  const [snapshots, setSnapshots] = useState<BalanceSnapshot[]>(initial.snapshots)

  const todayIso = new Date().toISOString().slice(0, 10)
  const [snapDate, setSnapDate] = useState(todayIso)
  const [snapBalance, setSnapBalance] = useState('')
  const [snapNote, setSnapNote] = useState('')

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ startDateIso, snapshots }),
      )
    } catch {
      // ignore storage errors
    }
  }, [startDateIso, snapshots])

  const evaluation = useMemo(
    () => evaluateHaul(startDateIso || null, snapshots, nisabRm, todayIso),
    [startDateIso, snapshots, nisabRm, todayIso],
  )

  const handleAddSnapshot = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number.parseFloat(snapBalance)
    if (!snapDate || !Number.isFinite(num) || num < 0) return

    const next: BalanceSnapshot = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dateIso: snapDate,
      balanceRm: num,
      note: snapNote.trim() || undefined,
    }
    setSnapshots((prev) =>
      [...prev, next].sort((a, b) => a.dateIso.localeCompare(b.dateIso)),
    )
    setSnapBalance('')
    setSnapNote('')
  }

  const handleDelete = (id: string) => {
    setSnapshots((prev) => prev.filter((s) => s.id !== id))
  }

  const ms = locale === 'ms'
  const isClosing = savingsMethod === 'closing'
  const assessedBalanceRm = isClosing
    ? evaluation.closingBalanceRm
    : evaluation.lowestBalanceRm

  return (
    <section className="no-print mt-8 rounded-2xl border border-[#E3E0D6] bg-white p-5 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-[#0B4F3A]">
            <CalendarClock className="h-5 w-5" />
            <h2 className="font-display text-2xl">
              {ms ? 'Penjejak Haul Simpanan (354 Hari Qamariah)' : 'Savings Haul Tracker (354-Day Lunar Year)'}
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#55635C]">
            {ms
              ? 'Rekod tarikh mula simpanan anda melepasi Nisab dan log baki bulanan di pelayar anda. Jika baki jatuh di bawah Nisab, haul akan dimulakan semula.'
              : 'Record the date your savings first crossed Nisab and log periodic balances locally. If your balance ever dips below Nisab, the haul resets.'}
          </p>
        </div>
        <span className="rounded-full bg-[#F7F6F2] px-2.5 py-1 text-[11px] font-medium text-[#55635C]">
          {ms ? 'Disimpan lokal di pelayar' : 'Saved locally in browser'}
        </span>
      </div>

      {/* Start Date + Status */}
      <div className="mt-5 grid gap-4 md:grid-cols-12 md:items-end">
        <div className="md:col-span-4">
          <label
            htmlFor="haul-start-date"
            className="mb-1.5 block text-xs font-medium text-[#44524B]"
          >
            {ms ? 'Tarikh Mula Haul (Mula Capai Nisab)' : 'Haul Start Date (First Crossed Nisab)'}
          </label>
          <input
            id="haul-start-date"
            type="date"
            value={startDateIso}
            onChange={(e) => setStartDateIso(e.target.value)}
            className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#14201A] focus:border-[#0B4F3A] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-8">
          {evaluation.status === 'empty' && (
            <div className="rounded-xl border border-dashed border-[#D8D4C8] bg-[#FAF9F6] px-4 py-3 text-xs text-[#55635C]">
              {ms
                ? 'Pilih tarikh mula haul untuk melihat kiraan detik 354 hari dan tarikh matang zakat simpanan anda.'
                : 'Pick your haul start date to see your 354-day lunar countdown and zakat due date.'}
            </div>
          )}

          {evaluation.status !== 'empty' && (
            <div className="rounded-xl border border-[#E3E0D6] bg-[#FAF9F6] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#14201A]">
                  {ms ? 'Tarikh Matang Haul:' : 'Haul Due Date:'}{' '}
                  <span className="text-[#0B4F3A]">{evaluation.haulEndDateIso}</span>
                </span>
                <span className="tabular-nums text-[#55635C]">
                  {evaluation.daysElapsed} / {LUNAR_YEAR_DAYS}{' '}
                  {ms ? 'hari' : 'days'} ({evaluation.progressPercent}%)
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3E0D6]">
                <div
                  className={`h-full transition-all ${
                    evaluation.dippedBelowNisab ? 'bg-amber-500' : 'bg-[#0B4F3A]'
                  }`}
                  style={{ width: `${evaluation.progressPercent}%` }}
                />
              </div>

              {evaluation.status === 'reset_required' && (
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    {ms
                      ? `Baki anda jatuh di bawah Nisab (${formatRm(nisabRm)}) pada ${evaluation.dipDateIso}. Mengikut hukum haul, kiraan 354 hari perlu dimulakan semula dari tarikh baki kembali ≥ Nisab.`
                      : `Your balance dipped below Nisab (${formatRm(nisabRm)}) on ${evaluation.dipDateIso}. Your 354-day haul resets from the next date your balance crosses Nisab again.`}
                  </span>
                </div>
              )}

              {evaluation.status === 'due' && (
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-[#0B4F3A]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {ms
                      ? `Cukup haul 354 hari! Kira Zakat Simpanan berdasarkan ${isClosing ? `baki pada hujung haul (${evaluation.haulEndDateIso})` : 'baki terendah dalam tempoh haul'}.`
                      : `354-day lunar haul complete! Calculate Zakat on Savings using your ${isClosing ? `balance at the end of the haul (${evaluation.haulEndDateIso})` : 'lowest balance during the haul'}.`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add Snapshot Form */}
      <form
        onSubmit={handleAddSnapshot}
        className="mt-5 grid gap-3 border-t border-[#EEECE4] pt-4 sm:grid-cols-12 sm:items-end"
      >
        <div className="sm:col-span-3">
          <label className="mb-1 block text-xs font-medium text-[#44524B]">
            {ms ? 'Tarikh Rekod' : 'Snapshot Date'}
          </label>
          <input
            type="date"
            value={snapDate}
            onChange={(e) => setSnapDate(e.target.value)}
            required
            className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#14201A]"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="mb-1 block text-xs font-medium text-[#44524B]">
            {ms ? 'Jumlah Baki (RM)' : 'Total Balance (RM)'}
          </label>
          <input
            type="number"
            min="0"
            step="any"
            placeholder="42000"
            value={snapBalance}
            onChange={(e) => setSnapBalance(e.target.value)}
            required
            className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs tabular-nums text-[#14201A]"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="mb-1 block text-xs font-medium text-[#44524B]">
            {ms ? 'Nota (pilihan)' : 'Note (optional)'}
          </label>
          <input
            type="text"
            placeholder={ms ? 'cth. Maybank + TnG' : 'e.g. Maybank + TnG'}
            value={snapNote}
            onChange={(e) => setSnapNote(e.target.value)}
            className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#14201A]"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B4F3A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#093F2E] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            {ms ? 'Tambah' : 'Add'}
          </button>
        </div>
      </form>

      {/* Snapshots Table + One-Click Sync */}
      {snapshots.length > 0 && (
        <div className="mt-4 space-y-3">
          <div className="overflow-x-auto rounded-xl border border-[#EEECE4]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F7F6F2] text-[#55635C]">
                <tr>
                  <th className="px-3 py-2 font-semibold">{ms ? 'Tarikh' : 'Date'}</th>
                  <th className="px-3 py-2 font-semibold">{ms ? 'Baki' : 'Balance'}</th>
                  <th className="px-3 py-2 font-semibold">{ms ? 'Status Nisab' : 'Nisab Check'}</th>
                  <th className="px-3 py-2 font-semibold">{ms ? 'Nota' : 'Note'}</th>
                  <th className="px-3 py-2 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEECE4]">
                {snapshots.map((s) => {
                  const below = s.balanceRm < nisabRm
                  return (
                    <tr key={s.id}>
                      <td className="px-3 py-2 tabular-nums">{s.dateIso}</td>
                      <td className="px-3 py-2 font-semibold tabular-nums">
                        {formatRm(s.balanceRm)}
                      </td>
                      <td className="px-3 py-2">
                        {below ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            {'< Nisab'}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-[#0B4F3A]">
                            ≥ Nisab
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-[#55635C]">{s.note ?? '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(s.id)}
                          aria-label="Delete snapshot"
                          className="text-[#55635C] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {assessedBalanceRm !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EFF6F2] px-4 py-3 text-xs">
              <div>
                <span className="text-[#44524B]">
                  {isClosing
                    ? ms
                      ? `Baki terakhir direkodkan (${evaluation.closingDateIso}):`
                      : `Latest recorded balance (${evaluation.closingDateIso}):`
                    : ms
                      ? 'Baki terendah direkodkan:'
                      : 'Lowest recorded balance:'}{' '}
                </span>
                <strong className="tabular-nums text-[#0B4F3A]">
                  {formatRm(assessedBalanceRm)}
                </strong>
              </div>
              <button
                type="button"
                onClick={() => onApplyBalance(assessedBalanceRm)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F3A] px-3 py-1.5 font-semibold text-white hover:bg-[#093F2E] transition-colors"
              >
                {ms
                  ? 'Guna baki ini dalam Zakat Simpanan'
                  : 'Apply to Zakat on Savings'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
