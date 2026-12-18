import { useEffect, useMemo, useRef, useState } from 'react'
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
import { MALAYSIA_STATES } from './data/states'
import { calculateSummary } from './engine/summary'
import { fetchLiveRates, type LiveRatesResponse } from './services/ratesClient'
import { HaulTracker } from './components/HaulTracker'

type TabId = 'pendapatan' | 'simpanan' | 'emas' | 'kwsp' | 'crypto'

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
  const [stateId, setStateId] = useState<string>('selangor')
  const [activeTab, setActiveTab] = useState<TabId>('pendapatan')
  const [showOverride, setShowOverride] = useState(false)
  const [showGuide, setShowGuide] = useState(true)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [copied, setCopied] = useState(false)

  const breakdownRef = useRef<HTMLDivElement | null>(null)
  const summaryRef = useRef<HTMLElement | null>(null)
  const calculatorRef = useRef<HTMLDivElement | null>(null)
  const [liveRates, setLiveRates] = useState<LiveRatesResponse | null>(null)
  const [useLiveGold, setUseLiveGold] = useState(true)

  const stateConfig =
    MALAYSIA_STATES.find((s) => s.id === stateId) ?? MALAYSIA_STATES[0]

  const [customNisab, setCustomNisab] = useState<number | null>(null)
  const [customGoldPrice, setCustomGoldPrice] = useState<number | null>(null)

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
  const nisab =
    customNisab ??
    (isLiveActive && liveRates ? liveRates.derivedNisabRm : stateConfig.nisabRm)
  const goldPrice =
    customGoldPrice ??
    (isLiveActive && liveRates
      ? liveRates.goldPricePerGramRm
      : stateConfig.goldPricePerGramRm)

  const [incomeMethod, setIncomeMethod] = useState<'net' | 'gross'>('net')
  const [annualSalary, setAnnualSalary] = useState('72000')
  const [bonusOther, setBonusOther] = useState('6000')
  const [deductionSelf, setDeductionSelf] = useState(
    String(stateConfig.haddulKifayah.self),
  )
  const [deductionSpouse, setDeductionSpouse] = useState('5000')
  const [deductionChildren, setDeductionChildren] = useState('4000')
  const [deductionParents, setDeductionParents] = useState('3600')
  const [deductionEpf, setDeductionEpf] = useState('7920')
  const [deductionTh, setDeductionTh] = useState('1200')

  const [savingsBalance, setSavingsBalance] = useState('45000')
  const [eWalletsBalance, setEWalletsBalance] = useState('0')
  const [asbBalance, setAsbBalance] = useState('0')
  const [tabungHajiBalance, setTabungHajiBalance] = useState('0')
  const [tabungHajiPaid, setTabungHajiPaid] = useState(true)
  const [savingsInterest, setSavingsInterest] = useState('0')

  const [goldStoredGrams, setGoldStoredGrams] = useState('0')
  const [goldWornGrams, setGoldWornGrams] = useState('0')

  const [kwspWithdrawal, setKwspWithdrawal] = useState('0')
  const [kwspAccount3, setKwspAccount3] = useState('0')

  const [cryptoValue, setCryptoValue] = useState('0')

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
            lowestBalanceRm: parsePositive(savingsBalance),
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
    ],
  )

  const handleStateChange = (newStateId: string) => {
    setStateId(newStateId)
    setCustomNisab(null)
    setCustomGoldPrice(null)
    const next = MALAYSIA_STATES.find((s) => s.id === newStateId)
    if (next) {
      setDeductionSelf(String(next.haddulKifayah.self))
    }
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
      `${t.summary.totalPayable}: ${formatRm(summary.totalAnnualZakatRm)} (${formatRm(summary.monthlyEquivalentRm)}/bln)`,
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
    <div className="min-h-screen bg-[#F7F6F2] text-[#14201A] pb-20 lg:pb-0">
      <header className="no-print border-b border-[#E3E0D6] bg-white/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B4F3A] text-[#F4E7C3] font-display text-xl">
              Z
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl leading-tight tracking-tight text-[#0B4F3A]">
                {t.appTitle}
              </h1>
              <p className="hidden sm:block text-xs text-[#55635C]">
                {t.appSubtitle}
              </p>
            </div>
          </div>

          <div
            className="inline-flex rounded-lg border border-[#D8D4C8] bg-[#F7F6F2] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLocale('ms')}
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                locale === 'ms'
                  ? 'bg-[#0B4F3A] text-white'
                  : 'text-[#44524B] hover:text-[#0B4F3A]'
              }`}
            >
              BM
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                locale === 'en'
                  ? 'bg-[#0B4F3A] text-white'
                  : 'text-[#44524B] hover:text-[#0B4F3A]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Beginner Quick Guide */}
        <section className="no-print mb-5 rounded-2xl border border-[#D8E5DF] bg-[#EFF6F2] px-4 py-3.5 sm:px-5">
          <button
            type="button"
            onClick={() => setShowGuide((prev) => !prev)}
            className="flex w-full items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#0B4F3A]"
          >
            <span className="inline-flex items-center gap-2">
              <HelpCircle className="h-4 w-4 shrink-0" />
              {t.beginnerToggle}
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 transition-transform ${
                showGuide ? 'rotate-180' : ''
              }`}
            />
          </button>
          <div className="accordion-panel" data-open={showGuide}>
            <div className="accordion-inner">
              <ul className="mt-3 grid gap-2 border-t border-[#D8E5DF] pt-3 text-xs leading-relaxed text-[#254035] sm:grid-cols-2">
                {t.beginnerItems.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0B4F3A] text-[10px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="no-print mb-6 rounded-2xl border border-[#E3E0D6] bg-white p-4 sm:p-5 shadow-xs">
          <div className="grid gap-4 md:grid-cols-12 md:items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="state-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#55635C]"
              >
                {t.stateLabel}
              </label>
              <select
                id="state-select"
                value={stateId}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-medium text-[#14201A] focus:border-[#0B4F3A] focus:outline-none focus:ring-2 focus:ring-[#0B4F3A]/20"
              >
                {MALAYSIA_STATES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {locale === 'ms' ? s.nameMs : s.nameEn} — {s.boardName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-3 md:col-span-7">
              <div className="rounded-xl bg-[#F7F6F2] px-3 py-2.5">
                <div className="text-[11px] font-medium text-[#55635C]">
                  {t.nisabLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-bold tabular-nums text-[#0B4F3A]">
                  {formatRm(nisab)}
                </div>
                <div className="mt-1 text-[10px] leading-snug text-[#55635C]">
                  {t.nisabHint}
                </div>
              </div>
              <div className="rounded-xl bg-[#F7F6F2] px-3 py-2.5">
                <div className="text-[11px] font-medium text-[#55635C]">
                  {t.urufLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-bold tabular-nums text-[#14201A]">
                  {stateConfig.urufGrams}g
                </div>
                <div className="mt-1 text-[10px] leading-snug text-[#55635C]">
                  {t.urufHint}
                </div>
              </div>
              <div className="rounded-xl bg-[#F7F6F2] px-3 py-2.5">
                <div className="text-[11px] font-medium text-[#55635C]">
                  {t.goldPriceLabel}
                </div>
                <div className="mt-0.5 text-sm sm:text-base font-bold tabular-nums text-[#14201A]">
                  {formatRm(goldPrice)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEECE4] pt-3 text-xs text-[#55635C]">
            <div className="flex flex-wrap items-center gap-3">
              {isLiveActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#0B4F3A]">
                  <Radio className="h-3 w-3" />
                  Live 85g Gold
                </span>
              )}
              <span>
                {t.lastUpdated}:{' '}
                <strong className="text-[#14201A]">
                  {isLiveActive && liveRates
                    ? liveRates.fetchedAt.slice(0, 10)
                    : stateConfig.lastUpdated}
                </strong>
              </span>
              <a
                href={stateConfig.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#0B4F3A] underline-offset-2 hover:underline"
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
                  className="font-medium text-[#55635C] hover:text-[#0B4F3A]"
                >
                  {useLiveGold ? 'Use state fixed rate' : 'Use live gold rate'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowOverride((prev) => !prev)}
                className="inline-flex items-center gap-1.5 font-medium text-[#0B4F3A] hover:underline"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {t.overrideRates}
              </button>
            </div>
          </div>

          {showOverride && (
            <div className="mt-3 grid gap-3 rounded-xl border border-[#E3E0D6] bg-[#FAF9F6] p-3.5 sm:grid-cols-3 sm:items-end">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44524B]">
                  {t.nisabLabel} (RM)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={nisab}
                  onChange={(e) => setCustomNisab(parsePositive(e.target.value))}
                  className="w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#44524B]">
                  {t.goldPriceLabel} (RM)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={goldPrice}
                  onChange={(e) =>
                    setCustomGoldPrice(parsePositive(e.target.value))
                  }
                  className="w-full rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setCustomNisab(null)
                  setCustomGoldPrice(null)
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D8D4C8] bg-white px-3 py-2 text-xs font-semibold text-[#14201A] hover:bg-[#F1EFE8]"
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
              className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              aria-label="Zakat categories"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                      active
                        ? 'border-[#0B4F3A] bg-[#0B4F3A] text-white shadow-xs'
                        : 'border-[#E3E0D6] bg-white text-[#14201A] hover:border-[#0B4F3A]/40'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 mb-1.5 ${
                        active ? 'text-[#F4E7C3]' : 'text-[#0B4F3A]'
                      }`}
                    />
                    <span className="text-xs font-semibold">{tab.label}</span>
                    <span
                      className={`mt-0.5 text-[11px] tabular-nums ${
                        active ? 'text-emerald-100' : 'text-[#55635C]'
                      }`}
                    >
                      {formatRm(tab.amount)}
                    </span>
                  </button>
                )
              })}
            </nav>

            <section className="rounded-2xl border border-[#E3E0D6] bg-white p-5 sm:p-6 shadow-xs">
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
                    <div className="inline-flex rounded-xl border border-[#D8D4C8] bg-[#F7F6F2] p-1 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => setIncomeMethod('net')}
                        className={`rounded-lg px-3 py-2 transition-colors ${
                          incomeMethod === 'net'
                            ? 'bg-white text-[#0B4F3A] shadow-2xs'
                            : 'text-[#55635C]'
                        }`}
                      >
                        {t.pendapatan.methodNet}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIncomeMethod('gross')}
                        className={`rounded-lg px-3 py-2 transition-colors ${
                          incomeMethod === 'gross'
                            ? 'bg-white text-[#0B4F3A] shadow-2xs'
                            : 'text-[#55635C]'
                        }`}
                      >
                        {t.pendapatan.methodGross}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-[#55635C]">
                      {incomeMethod === 'net'
                        ? t.pendapatan.methodNetHint
                        : t.pendapatan.methodGrossHint}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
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
                      {t.simpanan.desc}
                    </p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      label={t.simpanan.lowestBalance}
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
                    />
                    <Field
                      label={t.emas.wornGrams}
                      value={goldWornGrams}
                      onChange={setGoldWornGrams}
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

          <aside ref={summaryRef} className="lg:col-span-5 lg:sticky lg:top-24 space-y-4 scroll-mt-24">
            <section className="rounded-2xl border border-[#0B4F3A]/20 bg-[#0B4F3A] p-6 text-white shadow-sm">
              <div className="flex items-center justify-between text-xs text-emerald-100/90">
                <span className="uppercase tracking-wider font-semibold">
                  {t.summary.title}
                </span>
                <span>{stateConfig.boardName}</span>
              </div>

              <div className="mt-4">
                <div className="text-xs text-emerald-100/80">
                  {t.summary.totalPayable}
                </div>
                <div
                  key={summary.totalAnnualZakatRm}
                  className="animate-total-pulse mt-1 font-display text-4xl sm:text-5xl tabular-nums tracking-tight text-[#F4E7C3]"
                >
                  {formatRm(summary.totalAnnualZakatRm)}
                </div>
                <div className="mt-1.5 text-xs text-emerald-100/90 tabular-nums">
                  {t.summary.monthlyEquivalent}:{' '}
                  <strong className="text-white">
                    {formatRm(summary.monthlyEquivalentRm)}
                  </strong>{' '}
                  / bln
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
                          {t.summary.belowNisab}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="no-print mt-4 border-t border-white/15 pt-3">
                <button
                  type="button"
                  onClick={handleToggleBreakdown}
                  className="flex w-full items-center justify-between text-xs font-medium text-emerald-100 hover:text-white"
                >
                  <span>
                    {showBreakdown
                      ? t.summary.hideBreakdownBtn
                      : t.summary.showBreakdownBtn}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${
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
                  <div className="mt-3 space-y-3 rounded-xl bg-white/10 p-3.5 text-xs">
                    <div className="border-b border-white/15 pb-2 text-[11px] text-emerald-100">
                      <span className="font-semibold text-[#F4E7C3]">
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
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  <Printer className="h-4 w-4" />
                  {t.summary.printBtn}
                </button>
                <a
                  href={stateConfig.paymentPortalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F4E7C3] px-4 py-2.5 text-xs font-bold text-[#0B4F3A] hover:bg-[#EFE0B4] transition-colors"
                >
                  {t.summary.payPortalBtn}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>

            <section className="rounded-2xl border border-[#E3E0D6] bg-white p-4 text-xs text-[#44524B] space-y-2">
              <div className="font-semibold text-[#0B4F3A]">
                {t.summary.lhdnTitle}
              </div>
              <p className="leading-relaxed">{t.summary.lhdnDesc}</p>
              <div className="flex items-center gap-1.5 border-t border-[#EEECE4] pt-2 text-[11px] text-[#55635C]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B4F3A] shrink-0" />
                <span>{t.summary.privacyNote}</span>
              </div>
            </section>
          </aside>
        </div>

        {/* Local Haul Tracker */}
        <HaulTracker
          locale={locale}
          nisabRm={nisab}
          onApplyLowestBalance={(val) => {
            setSavingsBalance(String(val))
            setActiveTab('simpanan')
            requestAnimationFrame(() =>
              scrollSmoothly(calculatorRef.current, 'start'),
            )
          }}
        />

        {/* Common Scenarios FAQ */}
        <section className="no-print mt-8 rounded-2xl border border-[#E3E0D6] bg-white p-5 sm:p-6 shadow-xs">
          <div className="mb-4">
            <h2 className="font-display text-2xl text-[#0B4F3A]">
              {t.faq.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#55635C]">
              {t.faq.subtitle}
            </p>
          </div>

          <div className="divide-y divide-[#EEECE4]">
            {t.faq.items.map((item, idx) => {
              const isOpen = openFaqIdx === idx
              return (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#14201A] hover:text-[#0B4F3A]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#55635C] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div className="accordion-panel" data-open={isOpen}>
                    <div className="accordion-inner">
                      <div className="mt-2.5 space-y-2 text-xs sm:text-sm leading-relaxed text-[#44524B]">
                        <p>{item.a}</p>
                        <p className="rounded-xl bg-[#F7F6F2] px-3.5 py-2.5 text-xs text-[#254035]">
                          <strong className="text-[#0B4F3A]">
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

      {/* Mobile Sticky Summary Bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-[#0B4F3A]/20 bg-[#0B4F3A]/95 px-4 py-3 text-white backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-emerald-100/80">
              {t.summary.totalPayable}
            </div>
            <div className="font-display text-xl tabular-nums text-[#F4E7C3]">
              {formatRm(summary.totalAnnualZakatRm)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => scrollSmoothly(summaryRef.current, 'start')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4E7C3] px-3.5 py-2 text-xs font-bold text-[#0B4F3A]"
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
}: {
  label: string
  hint?: string
  value: string
  onChange: (val: string) => void
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[#44524B]">
        {label}
      </label>
      <input
        type="number"
        min="0"
        step="any"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-[#D8D4C8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-medium tabular-nums text-[#14201A] focus:border-[#0B4F3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F3A]/20"
      />
      {hint && (
        <p className="mt-1 text-[11px] leading-snug text-[#55635C]">{hint}</p>
      )}
    </div>
  )
}
