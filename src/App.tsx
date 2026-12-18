import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  Bitcoin,
  Building2,
  Check,
  ChevronDown,
  Coins,
  Copy,
  ExternalLink,
  HelpCircle,
  Landmark,
  Printer,
  Radio,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react'
import { COPY, type Locale } from './data/i18n'
import { AVAILABLE_STATES, UNCONFIRMED_STATES } from './data/states'
import { calculateSummary } from './engine/summary'
import { fetchLiveRates, type LiveRatesResponse } from './services/ratesClient'
import { HaulTracker } from './components/HaulTracker'

type TabId = 'pendapatan' | 'simpanan' | 'emas' | 'kwsp' | 'crypto'
type CardFinishId = 'emerald' | 'sapphire' | 'dusk' | 'obsidian'

interface CardFinish {
  id: CardFinishId
  label: string
  swatch: string
  cardGradient: string
  tabGradient: string
  accentText: string
  ctaBg: string
  ctaText: string
}

const CARD_FINISHES: CardFinish[] = [
  {
    id: 'emerald',
    label: 'Satin Emerald',
    swatch: 'linear-gradient(135deg, #106347 0%, #093526 100%)',
    cardGradient:
      'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 44%), linear-gradient(140deg, #0F513B 0%, #093526 54%, #0A3834 100%)',
    tabGradient: 'linear-gradient(135deg, #0F513B 0%, #082E22 100%)',
    accentText: '#EDE0B8',
    ctaBg: '#EDE0B8',
    ctaText: '#07261C',
  },
  {
    id: 'sapphire',
    label: 'Midnight Sapphire',
    swatch: 'linear-gradient(135deg, #2563EB 0%, #172554 100%)',
    cardGradient:
      'linear-gradient(118deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0) 44%), linear-gradient(140deg, #1D4ED8 0%, #1E3A8A 48%, #0F172A 100%)',
    tabGradient: 'linear-gradient(135deg, #1D4ED8 0%, #172554 100%)',
    accentText: '#DBEAFE',
    ctaBg: '#E0F2FE',
    ctaText: '#0F172A',
  },
  {
    id: 'dusk',
    label: 'Twilight Dusk',
    swatch: 'linear-gradient(135deg, #B45309 0%, #581C3C 100%)',
    cardGradient:
      'linear-gradient(118deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 44%), linear-gradient(140deg, #9A3412 0%, #6B2145 52%, #2B1024 100%)',
    tabGradient: 'linear-gradient(135deg, #9A3412 0%, #581C3C 100%)',
    accentText: '#FDE6D8',
    ctaBg: '#FDE6D8',
    ctaText: '#2B1024',
  },
  {
    id: 'obsidian',
    label: 'Obsidian Titanium',
    swatch: 'linear-gradient(135deg, #3F3F46 0%, #09090B 100%)',
    cardGradient:
      'linear-gradient(118deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 42%), linear-gradient(140deg, #2E2E33 0%, #18181B 54%, #09090B 100%)',
    tabGradient: 'linear-gradient(135deg, #27272A 0%, #09090B 100%)',
    accentText: '#F4F4F5',
    ctaBg: '#F4F4F5',
    ctaText: '#09090B',
  },
]

function getInitialFinish(): CardFinishId {
  try {
    const saved = window.localStorage.getItem('zakat_card_finish')
    if (
      saved === 'emerald' ||
      saved === 'sapphire' ||
      saved === 'dusk' ||
      saved === 'obsidian'
    ) {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'emerald'
}

function formatRm(value: number): string {
  return new Intl.NumberFormat('ms-MY', {
    style: 'currency',
    currency: 'MYR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function parsePositive(raw: string): number {
  const num = Number.parseFloat(raw)
  return Number.isFinite(num) && num > 0 ? num : 0
}

function scrollSmoothly(el: HTMLElement | null, block: ScrollLogicalPosition = 'nearest') {
  if (!el) return
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block })
}

function getInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem('zakat_locale')
    if (saved === 'en' || saved === 'ms') return saved
  } catch {
    // ignore storage errors
  }
  return 'ms'
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(getInitialLocale)
  const [finishId, setFinishId] = useState<CardFinishId>(getInitialFinish)
  const [stateId, setStateId] = useState<string>('selangor')
  const [activeTab, setActiveTab] = useState<TabId>('pendapatan')
  const [showOverride, setShowOverride] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [copied, setCopied] = useState(false)
  const nisabOverrideId = useId()
  const goldOverrideId = useId()

  const breakdownRef = useRef<HTMLDivElement | null>(null)
  const summaryRef = useRef<HTMLElement | null>(null)
  const calculatorRef = useRef<HTMLDivElement | null>(null)
  const [liveRates, setLiveRates] = useState<LiveRatesResponse | null>(null)
  const [useLiveGold, setUseLiveGold] = useState(false)

  const stateConfig =
    AVAILABLE_STATES.find((s) => s.id === stateId) ?? AVAILABLE_STATES[0]

  const savingsMethod = stateConfig.savingsMethod ?? 'lowest'

  const [customNisab, setCustomNisab] = useState<string | null>(null)
  const [customGoldPrice, setCustomGoldPrice] = useState<string | null>(null)

  const finish =
    CARD_FINISHES.find((f) => f.id === finishId) ?? CARD_FINISHES[0]

  useEffect(() => {
    try {
      window.localStorage.setItem('zakat_card_finish', finishId)
    } catch {
      // ignore storage errors
    }
  }, [finishId])

  useEffect(() => {
    try {
      window.localStorage.setItem('zakat_locale', locale)
    } catch {
      // ignore storage errors
    }
  }, [locale])

  useEffect(() => {
    let active = true
    fetchLiveRates().then((data) => {
      if (active && data) {
        setLiveRates(data)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const isLiveActive = Boolean(liveRates && liveRates.source === 'live' && useLiveGold)
  const defaultNisab =
    isLiveActive && liveRates ? liveRates.derivedNisabRm : stateConfig.nisabRm
  const defaultGoldPrice =
    isLiveActive && liveRates
      ? liveRates.goldPricePerGramRm
      : stateConfig.goldPricePerGramRm
  // A blank or zero override falls back to the default: a nisab of 0 would
  // make every ringgit zakatable.
  const nisab = parsePositive(customNisab ?? '') || defaultNisab
  const goldPrice = parsePositive(customGoldPrice ?? '') || defaultGoldPrice

  const [incomeMethod, setIncomeMethod] = useState<'net' | 'gross'>('net')
  const [annualSalary, setAnnualSalary] = useState('')
  const [bonusOther, setBonusOther] = useState('')
  const [deductionSelf, setDeductionSelf] = useState('')
  const [deductionSpouse, setDeductionSpouse] = useState('')
  const [deductionChildren, setDeductionChildren] = useState('')
  const [deductionParents, setDeductionParents] = useState('')
  const [deductionEpf, setDeductionEpf] = useState('')
  const [deductionTh, setDeductionTh] = useState('')

  const [savingsBalance, setSavingsBalance] = useState('')
  const [eWalletsBalance, setEWalletsBalance] = useState('')
  const [asbBalance, setAsbBalance] = useState('')
  const [tabungHajiBalance, setTabungHajiBalance] = useState('')
  const [tabungHajiPaid, setTabungHajiPaid] = useState(true)
  const [savingsInterest, setSavingsInterest] = useState('')

  const [goldStoredGrams, setGoldStoredGrams] = useState('')
  const [goldWornGrams, setGoldWornGrams] = useState('')

  const [kwspWithdrawal, setKwspWithdrawal] = useState('')
  const [kwspAccount3, setKwspAccount3] = useState('')

  const [cryptoValue, setCryptoValue] = useState('')

  const t = COPY[locale]

  const totalDeductions =
    parsePositive(deductionSelf) +
    parsePositive(deductionSpouse) +
    parsePositive(deductionChildren) +
    parsePositive(deductionParents) +
    parsePositive(deductionEpf) +
    parsePositive(deductionTh)

  const summary = useMemo(
    () =>
      calculateSummary(
        {
          pendapatan: {
            method: incomeMethod,
            annualSalaryRm: parsePositive(annualSalary),
            bonusAndOtherRm: parsePositive(bonusOther),
            deductionsRm: totalDeductions,
          },
          simpanan: {
            balanceRm: parsePositive(savingsBalance),
            eWalletsRm: parsePositive(eWalletsBalance),
            asbRm: parsePositive(asbBalance),
            tabungHajiRm: parsePositive(tabungHajiBalance),
            tabungHajiZakatPaid: tabungHajiPaid,
            interestPurificationRm: parsePositive(savingsInterest),
          },
          emas: {
            storedGrams: parsePositive(goldStoredGrams),
            wornGrams: parsePositive(goldWornGrams),
          },
          kwsp: {
            withdrawalAmountRm: parsePositive(kwspWithdrawal),
            account3BalanceRm: parsePositive(kwspAccount3),
          },
          crypto: {
            marketValueRm: parsePositive(cryptoValue),
          },
        },
        {
          nisabRm: nisab,
          goldPricePerGramRm: goldPrice,
          urufGrams: stateConfig.urufGrams,
          urufMethod: stateConfig.urufMethod,
          savingsMethod,
        },
      ),
    [
      incomeMethod,
      annualSalary,
      bonusOther,
      totalDeductions,
      savingsBalance,
      eWalletsBalance,
      asbBalance,
      tabungHajiBalance,
      tabungHajiPaid,
      savingsInterest,
      goldStoredGrams,
      goldWornGrams,
      kwspWithdrawal,
      kwspAccount3,
      cryptoValue,
      nisab,
      goldPrice,
      stateConfig.urufGrams,
      stateConfig.urufMethod,
      savingsMethod,
    ],
  )

  const hasAmount = (...values: string[]) =>
    values.some((value) => parsePositive(value) > 0)
  const entered: Record<TabId, boolean> = {
    pendapatan: hasAmount(annualSalary, bonusOther),
    simpanan: hasAmount(
      savingsBalance,
      eWalletsBalance,
      asbBalance,
      tabungHajiBalance,
    ),
    emas: hasAmount(goldStoredGrams, goldWornGrams),
    kwsp: hasAmount(kwspWithdrawal, kwspAccount3),
    crypto: hasAmount(cryptoValue),
  }

  const handleStateChange = (newStateId: string) => {
    const next = AVAILABLE_STATES.find((s) => s.id === newStateId)
    if (next && next.savingsMethod !== stateConfig.savingsMethod) {
      // These hold a different kind of balance under the new state's method.
      setSavingsBalance('')
      setEWalletsBalance('')
      setAsbBalance('')
      setTabungHajiBalance('')
      setSavingsInterest('')
    }
    setStateId(newStateId)
    setCustomNisab(null)
    setCustomGoldPrice(null)
  }

  const handleToggleBreakdown = () => {
    const nextOpen = !showBreakdown
    setShowBreakdown(nextOpen)
    if (nextOpen) {
      requestAnimationFrame(() => {
        setTimeout(() => scrollSmoothly(breakdownRef.current, 'nearest'), 80)
      })
    }
  }

  const handleCopySummary = async () => {
    const lines = [
      `${t.appTitle} (${stateConfig.boardName})`,
      `${t.nisabLabel}: ${formatRm(nisab)}`,
      `---`,
      `${t.tabs.pendapatan}: ${formatRm(summary.pendapatan.zakatPayableRm)}`,
      `${t.tabs.simpanan}: ${formatRm(summary.simpanan.zakatPayableRm)}`,
      `${t.tabs.emas}: ${formatRm(summary.emas.zakatPayableRm)}`,
      `${t.tabs.kwsp}: ${formatRm(summary.kwsp.zakatPayableRm)}`,
      `${t.tabs.crypto}: ${formatRm(summary.crypto.zakatPayableRm)}`,
      `---`,
      `${t.summary.totalPayable}: ${formatRm(summary.totalAnnualZakatRm)} (${formatRm(summary.monthlyEquivalentRm)}${locale === 'ms' ? '/bln' : '/mo'})`,
      `---`,
      t.summary.disclaimer,
    ].join('\n')

    try {
      await navigator.clipboard.writeText(lines)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const tabs: { id: TabId; label: string; icon: typeof Wallet; amount: number }[] = [
    {
      id: 'pendapatan',
      label: t.tabs.pendapatan,
      icon: Wallet,
      amount: summary.pendapatan.zakatPayableRm,
    },
    {
      id: 'simpanan',
      label: t.tabs.simpanan,
      icon: Landmark,
      amount: summary.simpanan.zakatPayableRm,
    },
    {
      id: 'emas',
      label: t.tabs.emas,
      icon: Coins,
      amount: summary.emas.zakatPayableRm,
    },
    {
      id: 'kwsp',
      label: t.tabs.kwsp,
      icon: Building2,
      amount: summary.kwsp.zakatPayableRm,
    },
    {
      id: 'crypto',
      label: t.tabs.crypto,
      icon: Bitcoin,
      amount: summary.crypto.zakatPayableRm,
    },
  ]

  return (
    <div className="min-h-screen text-[#0F1F18]">
      <header className="no-print sticky top-0 z-20 border-b border-emerald-950/8 bg-white/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl shadow-xs ring-1 ring-inset ring-white/15 transition-all duration-300"
              style={{
                background: finish.tabGradient,
                color: finish.accentText,
              }}
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 40 40"
                className="h-7 w-7"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="8"
                  y="8"
                  width="24"
                  height="24"
                  rx="3"
                  stroke="currentColor"
                  strokeOpacity="0.35"
                  strokeWidth="1.25"
                />
                <rect
                  x="8"
                  y="8"
                  width="24"
                  height="24"
                  rx="3"
                  transform="rotate(45 20 20)"
                  stroke="currentColor"
                  strokeOpacity="0.35"
                  strokeWidth="1.25"
                />
                <path
                  d="M14 14H26L14 26H26"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl leading-tight tracking-tight text-[#093D2D]">
                {t.appTitle}
              </h1>
              <p className="hidden sm:block text-xs text-[#4B5E55]">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          <div
            className="inline-flex rounded-full border border-emerald-950/10 bg-emerald-950/[0.04] p-1 text-xs font-semibold backdrop-blur-md"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              aria-pressed={locale === 'ms'}
              onClick={() => setLocale('ms')}
              className={`btn-tactile rounded-full px-3.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 ${
                locale === 'ms'
                  ? 'bg-gradient-to-b from-[#0D5E45] to-[#083B2B] text-white shadow-xs'
                  : 'text-[#44574E] hover:text-[#093D2D]'
              }`}
            >
              BM
            </button>
            <button
              type="button"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
              className={`btn-tactile rounded-full px-3.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 ${
                locale === 'en'
                  ? 'bg-gradient-to-b from-[#0D5E45] to-[#083B2B] text-white shadow-xs'
                  : 'text-[#44574E] hover:text-[#093D2D]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8 lg:pb-10">
        {/* Beginner Quick Guide */}
        <section className="no-print mb-5 rounded-[18px] border border-emerald-950/8 bg-white px-4 py-3.5 sm:px-5 shadow-2xs">
          <button
            type="button"
            aria-expanded={showGuide}
            onClick={() => setShowGuide((prev) => !prev)}
            className="btn-tactile flex w-full items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#093D2D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 rounded-lg"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle className="h-4 w-4 shrink-0 text-[#0B523C]" />
              {t.beginnerToggle}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#0B523C] transition-transform duration-200 ${
                showGuide ? 'rotate-180' : ''
              }`}
            />
          </button>
          <div className="accordion-panel" data-open={showGuide}>
            <div className="accordion-inner">
              <ul className="mt-3 grid gap-2.5 border-t border-emerald-950/8 pt-3 text-xs leading-relaxed text-[#254035] sm:grid-cols-2">
                {t.beginnerItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0F513B] to-[#082E22] text-[10px] font-bold text-[#EDE0B8]">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="apple-card no-print mb-6 rounded-[22px] p-4 sm:p-5">
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="state-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#4B5E55]"
              >
                {t.stateLabel}
              </label>
              <select
                id="state-select"
                value={stateId}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full rounded-xl border border-emerald-950/12 bg-white/90 px-3.5 py-2.5 text-sm font-medium text-[#0F1F18] shadow-2xs transition-colors hover:border-[#0B523C]/35 focus:border-[#0B523C] focus:outline-none focus:ring-2 focus:ring-[#0B523C]/20"
              >
                {AVAILABLE_STATES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {locale === 'ms' ? s.nameMs : s.nameEn} — {s.boardName}
                  </option>
                ))}
              </select>
              {UNCONFIRMED_STATES.length > 0 && (
                <p className="mt-1.5 text-[11px] leading-snug text-[#4B5E55]">
                  {t.statesPending}{' '}
                  {UNCONFIRMED_STATES.map((s) =>
                    locale === 'ms' ? s.nameMs : s.nameEn,
                  ).join(', ')}
                  .
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:col-span-7">
              <div className="rounded-xl border border-emerald-950/8 bg-[#F8F7F4] px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-[#526058]">
                  {t.nisabLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-semibold tabular-nums text-[#0B3B2C]">
                  {formatRm(nisab)}
                </div>
                <div className="mt-1 text-[10px] leading-snug text-[#637069]">
                  {t.nisabHint}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-950/8 bg-[#F8F7F4] px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-[#526058]">
                  {t.urufLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-semibold tabular-nums text-[#141816]">
                  {stateConfig.urufGrams}g
                </div>
                <div className="mt-1 text-[10px] leading-snug text-[#637069]">
                  {t.urufHint}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-950/8 bg-[#F8F7F4] px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-[#526058]">
                  {t.goldPriceLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-semibold tabular-nums text-[#141816]">
                  {formatRm(goldPrice)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-950/8 pt-3 text-xs text-[#4B5E55]">
            <div className="flex flex-wrap items-center gap-3">
              {isLiveActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#093D2D]">
                  <Radio className="h-3 w-3 text-emerald-600" />
                  {locale === 'ms'
                    ? 'Nilai emas semasa, bukan nisab rasmi negeri'
                    : "Live gold value, not your state's official nisab"}
                </span>
              )}
              <span>
                {t.lastUpdated}:{' '}
                <strong className="text-[#0F1F18]">
                  {isLiveActive && liveRates
                    ? liveRates.fetchedAt.slice(0, 10)
                    : stateConfig.lastUpdated}
                </strong>
              </span>
              <a
                href={stateConfig.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-tactile inline-flex items-center gap-1 font-medium text-[#0B523C] underline-offset-2 hover:underline"
              >
                {t.officialSource}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="flex items-center gap-3">
              {liveRates?.source === 'live' && (
                <button
                  type="button"
                  onClick={() => setUseLiveGold((prev) => !prev)}
                  className="btn-tactile rounded-lg px-2 py-1 font-medium text-[#4B5E55] hover:bg-emerald-950/5 hover:text-[#093D2D]"
                >
                  {useLiveGold
                    ? locale === 'ms'
                      ? 'Guna nisab negeri'
                      : 'Use state nisab'
                    : locale === 'ms'
                      ? 'Guna harga emas semasa'
                      : 'Use live gold price'}
                </button>
              )}
              <button
                type="button"
                aria-expanded={showOverride}
                onClick={() => setShowOverride((prev) => !prev)}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold text-[#0B523C] hover:bg-emerald-950/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {t.overrideRates}
              </button>
            </div>
          </div>

          {showOverride && (
            <div className="mt-3 grid gap-3 rounded-xl border border-emerald-950/10 bg-[#F5F8F6] p-3.5 sm:grid-cols-3 sm:items-end">
              <div>
                <label
                  htmlFor={nisabOverrideId}
                  className="mb-1 block text-xs font-medium text-[#3C5046]"
                >
                  {t.nisabLabel} (RM)
                </label>
                <input
                  id={nisabOverrideId}
                  type="number"
                  min="0"
                  step="1"
                  value={customNisab ?? String(defaultNisab)}
                  placeholder={String(defaultNisab)}
                  onChange={(e) => setCustomNisab(e.target.value)}
                  className="w-full rounded-xl border border-emerald-950/12 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B523C] focus:outline-none focus:ring-2 focus:ring-[#0B523C]/20"
                />
              </div>
              <div>
                <label
                  htmlFor={goldOverrideId}
                  className="mb-1 block text-xs font-medium text-[#3C5046]"
                >
                  {t.goldPriceLabel} (RM)
                </label>
                <input
                  id={goldOverrideId}
                  type="number"
                  min="0"
                  step="0.01"
                  value={customGoldPrice ?? String(defaultGoldPrice)}
                  placeholder={String(defaultGoldPrice)}
                  onChange={(e) => setCustomGoldPrice(e.target.value)}
                  className="w-full rounded-xl border border-emerald-950/12 bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B523C] focus:outline-none focus:ring-2 focus:ring-[#0B523C]/20"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setCustomNisab(null)
                  setCustomGoldPrice(null)
                }}
                className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-950/12 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1F18] shadow-2xs hover:bg-[#EEF3F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t.resetRates}
              </button>
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div ref={calculatorRef} className="no-print lg:col-span-7 space-y-4 scroll-mt-24">
            <nav
              role="tablist"
              aria-label="Zakat categories"
              className="grid grid-cols-2 gap-2 sm:grid-cols-5"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    style={
                      active ? { background: finish.tabGradient } : undefined
                    }
                    className={`btn-tactile flex flex-col items-start rounded-2xl border p-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 ${
                      active
                        ? 'border-transparent text-white shadow-sm ring-1 ring-inset ring-white/15'
                        : 'border-emerald-950/8 bg-white text-[#141816] hover:border-emerald-950/20 hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mb-1.5 ${
                        active ? '' : 'text-[#0B523C]'
                      }`}
                      style={active ? { color: finish.accentText } : undefined}
                    />
                    <span className="text-xs font-semibold leading-tight">
                      {tab.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] tabular-nums ${
                        active ? 'text-emerald-100/90' : 'text-[#4B5E55]'
                      }`}
                    >
                      {formatRm(tab.amount)}
                    </span>
                  </button>
                )
              })}
            </nav>

            <section
              role="tabpanel"
              className="apple-card rounded-[22px] p-5 sm:p-6"
            >
              {activeTab === 'pendapatan' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl text-[#0B4F3A]">
                      {t.pendapatan.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#55635C]">
                      {t.pendapatan.desc}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div
                      className="inline-flex rounded-full border border-emerald-950/10 bg-emerald-950/[0.04] p-1 text-xs font-semibold"
                      role="group"
                      aria-label="Income calculation method"
                    >
                      <button
                        type="button"
                        aria-pressed={incomeMethod === 'net'}
                        onClick={() => setIncomeMethod('net')}
                        className={`btn-tactile rounded-full px-3.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 ${
                          incomeMethod === 'net'
                            ? 'bg-white text-[#093D2D] shadow-xs ring-1 ring-emerald-950/5'
                            : 'text-[#4B5E55] hover:text-[#093D2D]'
                        }`}
                      >
                        {t.pendapatan.methodNet}
                      </button>
                      <button
                        type="button"
                        aria-pressed={incomeMethod === 'gross'}
                        onClick={() => setIncomeMethod('gross')}
                        className={`btn-tactile rounded-full px-3.5 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40 ${
                          incomeMethod === 'gross'
                            ? 'bg-white text-[#093D2D] shadow-xs ring-1 ring-emerald-950/5'
                            : 'text-[#4B5E55] hover:text-[#093D2D]'
                        }`}
                      >
                        {t.pendapatan.methodGross}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#4B5E55]">
                      {incomeMethod === 'net'
                        ? t.pendapatan.methodNetHint
                        : t.pendapatan.methodGrossHint}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
                    <Field
                      label={t.pendapatan.annualSalary}
                      hint={t.pendapatan.annualSalaryHint}
                      value={annualSalary}
                      onChange={setAnnualSalary}
                    />
                    <Field
                      label={t.pendapatan.bonusOther}
                      value={bonusOther}
                      onChange={setBonusOther}
                    />
                  </div>

                  {incomeMethod === 'net' && (
                    <div className="space-y-3 border-t border-[#EEECE4] pt-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-[#55635C]">
                        {t.pendapatan.deductionsHeading}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#4B5E55]">
                        {t.pendapatan.deductionsHint}
                      </p>
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        <Field
                          label={t.pendapatan.self}
                          value={deductionSelf}
                          onChange={setDeductionSelf}
                        />
                        <Field
                          label={t.pendapatan.spouse}
                          value={deductionSpouse}
                          onChange={setDeductionSpouse}
                        />
                        <Field
                          label={t.pendapatan.children}
                          value={deductionChildren}
                          onChange={setDeductionChildren}
                        />
                        <Field
                          label={t.pendapatan.parents}
                          value={deductionParents}
                          onChange={setDeductionParents}
                        />
                        <Field
                          label={t.pendapatan.epf}
                          value={deductionEpf}
                          onChange={setDeductionEpf}
                        />
                        <Field
                          label={t.pendapatan.tabungHaji}
                          value={deductionTh}
                          onChange={setDeductionTh}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'simpanan' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl text-[#0B4F3A]">
                      {t.simpanan.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#55635C]">
                      {savingsMethod === 'closing'
                        ? t.simpanan.descClosing
                        : t.simpanan.descLowest}
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={
                        savingsMethod === 'closing'
                          ? t.simpanan.balanceClosing
                          : t.simpanan.balanceLowest
                      }
                      value={savingsBalance}
                      onChange={setSavingsBalance}
                    />
                    <Field
                      label={t.simpanan.eWallets}
                      value={eWalletsBalance}
                      onChange={setEWalletsBalance}
                    />
                    <Field
                      label={t.simpanan.asb}
                      value={asbBalance}
                      onChange={setAsbBalance}
                    />
                    <Field
                      label={t.simpanan.tabungHaji}
                      value={tabungHajiBalance}
                      onChange={setTabungHajiBalance}
                    />
                    <Field
                      label={t.simpanan.interestPurify}
                      value={savingsInterest}
                      onChange={setSavingsInterest}
                    />
                  </div>
                  <label className="flex items-center gap-2.5 rounded-xl border border-[#E3E0D6] bg-[#FAF9F6] px-3.5 py-2.5 text-xs text-[#254035] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tabungHajiPaid}
                      onChange={(e) => setTabungHajiPaid(e.target.checked)}
                      className="h-4 w-4 accent-[#0B4F3A]"
                    />
                    <span>{t.simpanan.thPaidLabel}</span>
                  </label>
                </div>
              )}

              {activeTab === 'emas' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl text-[#0B4F3A]">
                      {t.emas.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#55635C]">{t.emas.desc}</p>
                  </div>
                  <div className="rounded-xl bg-[#FAF6EC] border border-[#E9D9B3] px-3.5 py-2.5 text-xs text-[#6B4E16]">
                    {t.emas.urufNote}{' '}
                    <strong>{stateConfig.urufGrams}g</strong> ({stateConfig.boardName})
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t.emas.storedGrams}
                      value={goldStoredGrams}
                      onChange={setGoldStoredGrams}
                      prefix=""
                      suffix="g"
                    />
                    <Field
                      label={t.emas.wornGrams}
                      value={goldWornGrams}
                      onChange={setGoldWornGrams}
                      prefix=""
                      suffix="g"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'kwsp' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl text-[#0B4F3A]">
                      {t.kwsp.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#55635C]">{t.kwsp.desc}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t.kwsp.withdrawalAmount}
                      value={kwspWithdrawal}
                      onChange={setKwspWithdrawal}
                    />
                    <Field
                      label={t.kwsp.account3Amount}
                      hint={t.kwsp.account3Hint}
                      value={kwspAccount3}
                      onChange={setKwspAccount3}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'crypto' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-display text-2xl text-[#0B4F3A]">
                      {t.crypto.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#55635C]">
                      {t.crypto.desc}
                    </p>
                  </div>
                  <Field
                    label={t.crypto.marketValue}
                    value={cryptoValue}
                    onChange={setCryptoValue}
                  />
                </div>
              )}
            </section>
          </div>

          <aside
            id="zakat-summary"
            ref={summaryRef}
            className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 scroll-mt-24"
          >
            <section
              className="apple-hero-card emerald-scroll rounded-[24px] border border-white/10 p-6 text-white transition-all duration-300 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto"
              style={{ background: finish.cardGradient }}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-white/80">
                <span className="uppercase tracking-wider font-semibold">
                  {t.summary.title}
                </span>
                <div className="no-print flex items-center gap-1.5" role="group" aria-label="Card finish">
                  {CARD_FINISHES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      aria-pressed={finishId === item.id}
                      onClick={() => setFinishId(item.id)}
                      style={{ background: item.swatch }}
                      className={`btn-tactile h-4 w-4 rounded-full ring-1 ring-white/30 ${
                        finishId === item.id
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-black/30 scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="mt-4" aria-live="polite">
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>{t.summary.totalPayable}</span>
                  <span className="text-[11px] font-medium text-white/85">
                    {stateConfig.boardName}
                  </span>
                </div>
                <div
                  key={summary.totalAnnualZakatRm}
                  className="animate-total-pulse mt-1 font-display text-4xl sm:text-5xl tabular-nums tracking-tight drop-shadow-xs"
                  style={{ color: finish.accentText }}
                >
                  {formatRm(summary.totalAnnualZakatRm)}
                </div>
                <div className="mt-1.5 text-xs text-emerald-100/90 tabular-nums">
                  {t.summary.monthlyEquivalent}:{' '}
                  <strong className="text-white">
                    {formatRm(summary.monthlyEquivalentRm)}
                  </strong>{' '}
                  {locale === 'ms' ? '/ bln' : '/ mo'}
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-white/15 pt-4 text-sm">
                {tabs.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between"
                  >
                    <dt className="text-emerald-100/90">{item.label}</dt>
                    <dd className="font-semibold tabular-nums">
                      {item.amount > 0 ? (
                        formatRm(item.amount)
                      ) : (
                        <span className="text-xs font-normal text-emerald-200/70">
                          {entered[item.id]
                            ? t.summary.belowNisab
                            : t.summary.notEntered}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="no-print mt-4 border-t border-white/15 pt-3">
                <button
                  type="button"
                  aria-expanded={showBreakdown}
                  onClick={handleToggleBreakdown}
                  className="btn-tactile flex w-full items-center justify-between rounded-lg py-1 text-xs font-medium text-emerald-100 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E7C1]/50"
                >
                  <span>
                    {showBreakdown
                      ? t.summary.hideBreakdownBtn
                      : t.summary.showBreakdownBtn}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-200 ${
                      showBreakdown ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              </div>

              <div
                ref={breakdownRef}
                className="accordion-panel scroll-mt-24"
                data-open={showBreakdown}
              >
                <div className="accordion-inner">
                  <div className="mt-3 space-y-3 rounded-2xl border border-white/10 bg-black/20 p-3.5 text-xs backdrop-blur-sm">
                    <div className="border-b border-white/15 pb-2 text-[11px] text-emerald-100">
                      <span className="font-semibold text-[#F6E7C1]">
                        {t.summary.jurisdictionLabel}:
                      </span>{' '}
                      {stateConfig.boardName} (Nisab {formatRm(nisab)}, Uruf{' '}
                      {stateConfig.urufGrams}g)
                    </div>

                    {[
                      { key: 'pendapatan', label: t.tabs.pendapatan, res: summary.pendapatan },
                      { key: 'simpanan', label: t.tabs.simpanan, res: summary.simpanan },
                      { key: 'emas', label: t.tabs.emas, res: summary.emas },
                      { key: 'kwsp', label: t.tabs.kwsp, res: summary.kwsp },
                      { key: 'crypto', label: t.tabs.crypto, res: summary.crypto },
                    ].map(({ key, label, res }) => (
                      <div key={key} className="space-y-1">
                        <div className="font-semibold text-white">{label}</div>
                        <div className="text-[11px] text-emerald-100/80">
                          {locale === 'ms' ? res.trace.ruleMs : res.trace.ruleEn}
                        </div>
                        <ul className="space-y-0.5 text-[11px] text-emerald-50/90">
                          {res.trace.steps.map((step, i) => (
                            <li key={i} className="flex justify-between gap-2">
                              <span>
                                {locale === 'ms' ? step.labelMs : step.labelEn}
                              </span>
                              <span className="tabular-nums font-medium">
                                {step.value}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="text-[11px] font-medium text-[#F4E7C3]">
                          {locale === 'ms'
                            ? res.trace.verdictMs
                            : res.trace.verdictEn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="no-print mt-5 grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#F4E7C3]" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? t.summary.copiedBtn : t.summary.copyBtn}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-tactile inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/12 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6E7C1]/50"
                >
                  <Printer className="h-4 w-4" />
                  {t.summary.printBtn}
                </button>
                <a
                  href={stateConfig.paymentPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: finish.ctaBg,
                    color: finish.ctaText,
                  }}
                  className="btn-tactile sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-xs hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  {t.summary.payPortalBtn}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>

            <section className="apple-card rounded-[20px] p-4 text-xs text-[#3C5046] space-y-2">
              <div className="font-semibold text-[#093D2D]">
                {t.summary.lhdnTitle}
              </div>
              <p className="leading-relaxed">{t.summary.lhdnDesc}</p>
              <div className="flex items-center gap-1.5 border-t border-emerald-950/8 pt-2 text-[11px] text-[#4B5E55]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B523C] shrink-0" />
                <span>{t.summary.privacyNote}</span>
              </div>
              <div className="border-t border-emerald-950/8 pt-2 leading-relaxed">
                <strong className="text-[#093D2D]">
                  {t.summary.disclaimerTitle}:
                </strong>{' '}
                {t.summary.disclaimer}
              </div>
            </section>
          </aside>
        </div>

        {/* Local Haul Tracker */}
        <HaulTracker
          locale={locale}
          nisabRm={nisab}
          savingsMethod={savingsMethod}
          onApplyBalance={(val) => {
            setSavingsBalance(String(val))
            setActiveTab('simpanan')
            requestAnimationFrame(() =>
              scrollSmoothly(calculatorRef.current, 'start'),
            )
          }}
        />

        {/* Common Scenarios FAQ */}
        <section className="apple-card no-print mt-8 rounded-[22px] p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display text-2xl text-[#093D2D]">
              {t.faq.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#4B5E55]">
              {t.faq.subtitle}
            </p>
          </div>

          <div className="divide-y divide-emerald-950/8">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaqIdx === idx
              return (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="btn-tactile flex w-full items-center justify-between gap-3 rounded-lg py-0.5 text-left text-sm font-semibold text-[#0F1F18] hover:text-[#0B523C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B523C]/40"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#4B5E55] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div className="accordion-panel" data-open={isOpen}>
                    <div className="accordion-inner">
                      <div className="mt-2.5 space-y-2 text-xs sm:text-sm leading-relaxed text-[#3C5046]">
                        <p>{item.a}</p>
                        <p className="rounded-xl border border-emerald-950/8 bg-[#F8F7F4] px-3.5 py-2.5 text-xs text-[#254035]">
                          <strong className="text-[#093D2D]">
                            {t.faq.whyLabel}
                          </strong>{' '}
                          {item.why}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      {/* Mobile Sticky Live Total Bar */}
      <div
        className="no-print lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-white/15 px-4 py-3 text-white backdrop-blur-xl shadow-[0_-8px_24px_rgba(6,39,29,0.22)]"
        style={{ background: finish.tabGradient }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/80">
              {t.summary.totalPayable}
            </div>
            <div
              className="font-display text-2xl leading-none tabular-nums"
              style={{ color: finish.accentText }}
            >
              {formatRm(summary.totalAnnualZakatRm)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => scrollSmoothly(summaryRef.current, 'start')}
            style={{
              backgroundColor: finish.ctaBg,
              color: finish.ctaText,
            }}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold shadow-xs"
          >
            {t.summary.mobileViewSummary}
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({
  label,
  hint,
  value,
  onChange,
  prefix = 'RM',
  suffix,
}: {
  label: string
  hint?: string
  value: string
  onChange: (val: string) => void
  prefix?: string
  suffix?: string
}) {
  const inputId = useId()
  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-xs font-medium text-[#3C5046]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-xs font-semibold text-[#5A6E64]"
          >
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          value={value}
          placeholder="0"
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-xl border border-emerald-950/12 bg-white/90 py-2.5 text-sm font-medium tabular-nums text-[#0F1F18] shadow-2xs transition-all hover:border-[#0B523C]/35 focus:border-[#0B523C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B523C]/20 ${
            prefix ? 'pl-10' : 'pl-3.5'
          } ${suffix ? 'pr-9' : 'pr-3.5'}`}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 text-xs font-semibold text-[#5A6E64]"
          >
            {suffix}
          </span>
        )}
      </div>
      {hint && (
        <p className="mt-1 text-[11px] leading-snug text-[#4B5E55]">{hint}</p>
      )}
    </div>
  )
}
