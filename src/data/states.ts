import type { UrufMethod } from '../engine/types'

export interface HaddulKifayahDefaults {
  self: number
  spouse: number
  childWorkingOrUni: number
  childSchooling: number
  childUnder7: number
  parentSupport: number
}

export interface StateZakatConfig {
  id: string
  nameMs: string
  nameEn: string
  boardName: string
  nisabRm: number
  goldPricePerGramRm: number
  urufGrams: number
  /** Defaults to 'excess' when omitted. */
  urufMethod?: UrufMethod
  haddulKifayah: HaddulKifayahDefaults
  lastUpdated: string
  sourceUrl: string
  paymentPortalUrl: string
}

const DEFAULT_HK: HaddulKifayahDefaults = {
  self: 12000,
  spouse: 5000,
  childWorkingOrUni: 4000,
  childSchooling: 2500,
  childUnder7: 1500,
  parentSupport: 3600,
}

export const MALAYSIA_STATES: StateZakatConfig[] = [
  {
    id: 'selangor',
    nameMs: 'Selangor',
    nameEn: 'Selangor',
    boardName: 'Lembaga Zakat Selangor (LZS)',
    nisabRm: 38748,
    goldPricePerGramRm: 455.86,
    urufGrams: 800,
    haddulKifayah: {
      self: 12000,
      spouse: 5000,
      childWorkingOrUni: 6000,
      childSchooling: 4000,
      childUnder7: 2000,
      parentSupport: 3600,
    },
    lastUpdated: '2026-12-18',
    sourceUrl: 'https://www.zakatselangor.com.my/',
    paymentPortalUrl: 'https://www.zakatselangor.com.my/',
  },
  {
    id: 'wp',
    nameMs: 'Wilayah Persekutuan (KL, Putrajaya, Labuan)',
    nameEn: 'Federal Territories (KL, Putrajaya, Labuan)',
    boardName: 'PPZ-MAIWP',
    nisabRm: 33996,
    goldPricePerGramRm: 399.95,
    // Uruf 800g, charged on the full weight (PPZ-MAIWP 900g worked example):
    // https://www.zakat.com.my/info-zakat/jenis-jenis-zakat/zakat-emas/
    urufGrams: 800,
    urufMethod: 'whole',
    haddulKifayah: {
      self: 12000,
      spouse: 5000,
      childWorkingOrUni: 4800,
      childSchooling: 3000,
      childUnder7: 1800,
      parentSupport: 3600,
    },
    lastUpdated: '2026-12-18',
    sourceUrl: 'https://www.zakat.com.my/',
    paymentPortalUrl: 'https://www.zakat.com.my/',
  },
  {
    id: 'johor',
    nameMs: 'Johor',
    nameEn: 'Johor',
    boardName: 'Majlis Agama Islam Negeri Johor (MAINJ)',
    nisabRm: 47180,
    goldPricePerGramRm: 555.06,
    urufGrams: 850,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.maij.gov.my/',
    paymentPortalUrl: 'https://www.maij.gov.my/',
  },
  {
    id: 'penang',
    nameMs: 'Pulau Pinang',
    nameEn: 'Penang',
    boardName: 'Zakat MAINPP (Pulau Pinang)',
    nisabRm: 33890,
    goldPricePerGramRm: 398.71,
    urufGrams: 165,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://zakat.mainpp.gov.my/',
    paymentPortalUrl: 'https://zakat.mainpp.gov.my/',
  },
  {
    id: 'perak',
    nameMs: 'Perak',
    nameEn: 'Perak',
    boardName: 'Majlis Agama Islam & Adat Melayu Perak (MAIPk)',
    nisabRm: 45754,
    goldPricePerGramRm: 538.28,
    urufGrams: 500,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.maipk.gov.my/',
    paymentPortalUrl: 'https://www.maipk.gov.my/',
  },
  {
    id: 'kedah',
    nameMs: 'Kedah',
    nameEn: 'Kedah',
    boardName: 'Lembaga Zakat Negeri Kedah (LZNK)',
    nisabRm: 32871,
    goldPricePerGramRm: 386.72,
    urufGrams: 170,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.lznk.com.my/',
    paymentPortalUrl: 'https://www.lznk.com.my/',
  },
  {
    id: 'kelantan',
    nameMs: 'Kelantan',
    nameEn: 'Kelantan',
    boardName: 'Majlis Agama Islam Kelantan (MAIK)',
    // Nisab 2026 from the MAIK homepage; gold price is nisab / 85g.
    nisabRm: 37401,
    goldPricePerGramRm: 440.01,
    // Uruf 600g:
    // https://www.e-maik.my/v2/index.php/en/arkib/koleksi-berita/zakat-emas-perhiasan-sering-dianggap-remeh
    urufGrams: 600,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-12-18',
    sourceUrl: 'https://www.e-maik.my/',
    paymentPortalUrl: 'https://www.e-maik.my/',
  },
  {
    id: 'terengganu',
    nameMs: 'Terengganu',
    nameEn: 'Terengganu',
    boardName: 'MAIDAM Terengganu',
    nisabRm: 49102,
    goldPricePerGramRm: 577.67,
    urufGrams: 850,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://ezakat.maidam.gov.my/',
    paymentPortalUrl: 'https://ezakat.maidam.gov.my/',
  },
  {
    id: 'pahang',
    nameMs: 'Pahang',
    nameEn: 'Pahang',
    boardName: 'MUIP / Pusat Kutipan Zakat Pahang (PKZP)',
    nisabRm: 29400,
    goldPricePerGramRm: 345.88,
    urufGrams: 500,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.zakatpahang.my/',
    paymentPortalUrl: 'https://ezakat.muip.gov.my/',
  },
  {
    id: 'negeri-sembilan',
    nameMs: 'Negeri Sembilan',
    nameEn: 'Negeri Sembilan',
    boardName: 'Majlis Agama Islam Negeri Sembilan (MAINS)',
    nisabRm: 29650,
    goldPricePerGramRm: 348.82,
    urufGrams: 200,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.mains.gov.my/',
    paymentPortalUrl: 'https://www.mains.gov.my/',
  },
  {
    id: 'melaka',
    nameMs: 'Melaka',
    nameEn: 'Melaka',
    boardName: 'Majlis Agama Islam Melaka (MAIM) / Zakat Melaka',
    nisabRm: 40092.42,
    goldPricePerGramRm: 471.68,
    urufGrams: 180,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-12-18',
    sourceUrl: 'https://www.maim.gov.my/',
    paymentPortalUrl: 'https://www.izakat.com/',
  },
  {
    id: 'perlis',
    nameMs: 'Perlis',
    nameEn: 'Perlis',
    boardName: 'MAIPs Perlis',
    nisabRm: 29350,
    goldPricePerGramRm: 345.29,
    urufGrams: 85,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.maips.gov.my/',
    paymentPortalUrl: 'https://zakatperlis.com/',
  },
  {
    id: 'sabah',
    nameMs: 'Sabah',
    nameEn: 'Sabah',
    boardName: 'Bahagian Zakat & Fitrah MUIS',
    nisabRm: 36979,
    goldPricePerGramRm: 435.05,
    urufGrams: 152,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-12-18',
    sourceUrl: 'https://appszakat.sabah.gov.my/',
    paymentPortalUrl: 'https://appszakat.sabah.gov.my/',
  },
  {
    id: 'sarawak',
    nameMs: 'Sarawak',
    nameEn: 'Sarawak',
    boardName: 'Tabung Baitulmal Sarawak (TBS)',
    nisabRm: 29250,
    goldPricePerGramRm: 344.12,
    urufGrams: 90,
    haddulKifayah: DEFAULT_HK,
    lastUpdated: '2026-01-15',
    sourceUrl: 'https://www.tbs.org.my/',
    paymentPortalUrl: 'https://www.tbs.org.my/',
  },
]
