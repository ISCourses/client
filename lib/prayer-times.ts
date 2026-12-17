// Prayer times data: location search (Open-Meteo geocoding, free, no API key) and monthly
// prayer schedules with Islamic dates, calculated in the browser with the adhan library.

import { CalculationMethod, CalculationParameters, Coordinates, Madhab, PrayerTimes } from 'adhan'

export type PrayerLocation = {
  name: string // e.g. "Chicago, IL"
  latitude: number
  longitude: number
  timezone: string
}

export type PrayerSettings = {
  method: number // calculation method id (AlAdhan's numbering, kept so saved choices still work)
  school: 0 | 1 // Asr: 0 = Standard (Shafi, Maliki, Hanbali), 1 = Hanafi
}

export const PRAYER_NAMES = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
export type PrayerName = (typeof PRAYER_NAMES)[number]

export type PrayerDay = {
  gregorian: { day: number; month: number; year: number; weekday: string }
  hijri: { day: number; month: number; year: number }
  times: Record<PrayerName, string> // "HH:MM", 24-hour, in the location's time zone
}

export const DEFAULT_LOCATION: PrayerLocation = {
  name: 'Chicago, IL',
  latitude: 41.85003,
  longitude: -87.65005,
  timezone: 'America/Chicago'
}

export const DEFAULT_SETTINGS: PrayerSettings = { method: 2, school: 0 }

export const CALCULATION_METHODS: { id: number; name: string; detail: string }[] = [
  { id: 2, name: 'Islamic Society of North America', detail: 'Fajr 15.0°, Isha 15.0°' },
  { id: 3, name: 'Muslim World League', detail: 'Fajr 18.0°, Isha 17.0°' },
  { id: 4, name: 'Umm Al-Qura University, Makkah', detail: 'Fajr 18.5°, Isha 90 min after Maghrib' },
  { id: 5, name: 'Egyptian General Authority of Survey', detail: 'Fajr 19.5°, Isha 17.5°' },
  { id: 1, name: 'University of Islamic Sciences, Karachi', detail: 'Fajr 18.0°, Isha 18.0°' },
  { id: 15, name: 'Moonsighting Committee Worldwide', detail: 'Seasonal Fajr and Isha' }
]

export const ASR_SCHOOLS = [
  { id: 0 as const, name: 'Standard (Shafi, Maliki, Hanbali)' },
  { id: 1 as const, name: 'Hanafi' }
]

export const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  "Rabi' Al-Awwal",
  "Rabi' Al-Thani",
  'Jumada Al-Awwal',
  'Jumada Al-Thani',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhul Qi'dah",
  'Dhul Hijjah'
]

const US_STATES: Record<string, string> = {
  Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO',
  Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', 'Washington, D.C.': 'DC', Florida: 'FL',
  Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS',
  Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI',
  Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV',
  'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC',
  'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI',
  'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT',
  Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY', 'Puerto Rico': 'PR'
}

type GeocodeResult = {
  name: string
  latitude: number
  longitude: number
  timezone?: string
  country?: string
  country_code?: string
  admin1?: string
}

function locationName(r: GeocodeResult) {
  if (r.country_code === 'US') {
    const state = r.admin1 ? US_STATES[r.admin1] || r.admin1 : ''
    return state ? `${r.name}, ${state}` : r.name
  }
  return [r.name, r.admin1 && r.admin1 !== r.name ? r.admin1 : '', r.country].filter(Boolean).join(', ')
}

// Search by city name or ZIP code. Five-digit numbers are treated as US ZIP codes.
export async function searchLocations(query: string): Promise<PrayerLocation[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const isUsZip = /^\d{5}$/.test(q)
  // "Chicago, IL" style input: search the city name only
  const name = isUsZip ? q : q.split(',')[0].trim()
  const params = new URLSearchParams({ name, count: '8', language: 'en', format: 'json' })
  if (isUsZip) params.set('countryCode', 'US')

  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`)
  if (!res.ok) throw new Error('Location search failed')
  const data = await res.json()
  const withTimezone: GeocodeResult[] = (data.results || []).filter((r: GeocodeResult) => r.timezone)
  // The search is fuzzy; for city names, keep results whose name contains what was typed
  const nameMatches = isUsZip
    ? withTimezone
    : withTimezone.filter((r) => r.name.toLowerCase().includes(name.toLowerCase()))
  const results = nameMatches.length > 0 ? nameMatches : withTimezone

  // If the user typed a state or country after a comma, prefer matching results
  const qualifier = isUsZip ? '' : q.split(',').slice(1).join(',').trim().toLowerCase()
  const ranked = qualifier
    ? [...results].sort((a, b) => Number(matches(b, qualifier)) - Number(matches(a, qualifier)))
    : results

  return ranked.map((r) => ({
    name: locationName(r),
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone as string
  }))
}

function matches(r: GeocodeResult, qualifier: string) {
  const state = r.admin1 ? (US_STATES[r.admin1] || '').toLowerCase() : ''
  return [r.admin1, r.country, r.country_code, state].some((v) => v && v.toLowerCase() === qualifier)
}

const monthCache = new Map<string, PrayerDay[]>()

// adhan's built-in parameters for each AlAdhan method id the site offers
const METHOD_PARAMS: Record<number, () => CalculationParameters> = {
  2: CalculationMethod.NorthAmerica,
  3: CalculationMethod.MuslimWorldLeague,
  4: CalculationMethod.UmmAlQura,
  5: CalculationMethod.Egyptian,
  1: CalculationMethod.Karachi,
  15: CalculationMethod.MoonsightingCommittee
}

function calculationParams(settings: PrayerSettings) {
  const params = (METHOD_PARAMS[settings.method] ?? CalculationMethod.NorthAmerica)()
  // adhan adds a minute to Dhuhr for most methods; the published tables (and AlAdhan) do not.
  // The Moonsighting Committee's own adjustments are part of that method, so keep them.
  if (settings.method !== 15) params.methodAdjustments = { ...params.methodAdjustments, dhuhr: 0 }
  params.madhab = settings.school === 1 ? Madhab.Hanafi : Madhab.Shafi
  return params
}

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Umm al-Qura Islamic calendar (the same dates AlAdhan gave), from the browser's own calendar support
let hijriFormat: Intl.DateTimeFormat | null = null
function hijriDate(year: number, month: number, day: number): PrayerDay['hijri'] {
  if (!hijriFormat) {
    const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }
    try {
      hijriFormat = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', options)
    } catch {
      hijriFormat = new Intl.DateTimeFormat('en-US-u-ca-islamic', options)
    }
  }
  const parts = Object.fromEntries(
    hijriFormat.formatToParts(new Date(Date.UTC(year, month - 1, day))).map((p) => [p.type, p.value])
  )
  return { day: parseInt(parts.day, 10), month: parseInt(parts.month, 10), year: parseInt(parts.year, 10) }
}

// "HH:MM" (24-hour) for a moment, in the location's time zone
function clockTime(date: Date, timezone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  )
  return `${parts.hour}:${parts.minute}`
}

function calculateDay(location: PrayerLocation, settings: PrayerSettings, year: number, month: number, day: number) {
  const prayerTimes = new PrayerTimes(
    new Coordinates(location.latitude, location.longitude),
    new Date(year, month - 1, day),
    calculationParams(settings)
  )
  const moments: Record<PrayerName, Date> = {
    Fajr: prayerTimes.fajr,
    Sunrise: prayerTimes.sunrise,
    Dhuhr: prayerTimes.dhuhr,
    Asr: prayerTimes.asr,
    Maghrib: prayerTimes.maghrib,
    Isha: prayerTimes.isha
  }
  return {
    gregorian: { day, month, year, weekday: WEEKDAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()] },
    hijri: hijriDate(year, month, day),
    times: Object.fromEntries(
      PRAYER_NAMES.map((name) => [name, clockTime(moments[name], location.timezone)])
    ) as Record<PrayerName, string>
  }
}

function cacheKey(kind: string, location: PrayerLocation, settings: PrayerSettings, a: number, b: number) {
  return [kind, location.latitude, location.longitude, location.timezone, settings.method, settings.school, a, b].join('|')
}

// Prayer times for every day of a month (month is 1-12). Calculated in the browser, so it
// works without any outside service.
export async function fetchPrayerMonth(
  location: PrayerLocation,
  settings: PrayerSettings,
  year: number,
  month: number
): Promise<PrayerDay[]> {
  const key = cacheKey('g', location, settings, year, month)
  const cached = monthCache.get(key)
  if (cached) return cached
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const days = Array.from({ length: daysInMonth }, (_, i) => calculateDay(location, settings, year, month, i + 1))
  monthCache.set(key, days)
  return days
}

// A known date to start from: 1 Rabi' Al-Thani 1448 was 12 September 2026
const HIJRI_ANCHOR = { year: 1448, month: 4, utc: Date.UTC(2026, 8, 12) }
const DAY_MS = 24 * 60 * 60 * 1000

// Prayer times for every day of an Islamic month (month is 1-12)
export async function fetchHijriMonth(
  location: PrayerLocation,
  settings: PrayerSettings,
  hijriYear: number,
  hijriMonth: number
): Promise<PrayerDay[]> {
  const key = cacheKey('h', location, settings, hijriYear, hijriMonth)
  const cached = monthCache.get(key)
  if (cached) return cached

  // Estimate where the month starts (months average 29.53 days), then scan around it
  const monthsAway = (hijriYear - HIJRI_ANCHOR.year) * 12 + (hijriMonth - HIJRI_ANCHOR.month)
  const estimate = HIJRI_ANCHOR.utc + Math.round(monthsAway * 29.530589) * DAY_MS
  const days: PrayerDay[] = []
  for (let offset = -20; offset <= 50; offset++) {
    const d = new Date(estimate + offset * DAY_MS)
    const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]
    const h = hijriDate(y, m, day)
    if (h.year === hijriYear && h.month === hijriMonth) days.push(calculateDay(location, settings, y, m, day))
    else if (days.length) break
  }
  monthCache.set(key, days)
  return days
}

// Current date and time at the location (not the visitor's own time zone)
export function nowInTimezone(timezone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hourCycle: 'h23'
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value])
  )
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    secondsOfDay: Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)
  }
}

export function toSeconds(time: string) {
  const [h, m] = time.split(':').map(Number)
  return h * 3600 + m * 60
}

// "18:15" -> "06:15 PM"
export function formatTime12h(time: string) {
  const [h, m] = time.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`
}

export function formatCountdown(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds))
  const hh = String(Math.floor(s / 3600)).padStart(2, '0')
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

export function formatHijri(h: PrayerDay['hijri']) {
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]}, ${h.year}`
}

const GREGORIAN_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export function gregorianMonthName(month: number) {
  return GREGORIAN_MONTHS[month - 1]
}

// "12 October, 2026"
export function formatGregorian(g: PrayerDay['gregorian']) {
  return `${g.day} ${GREGORIAN_MONTHS[g.month - 1]}, ${g.year}`
}

// Which prayer is current and which is next, for a day's times at a given moment.
// Before Fajr, Isha (from the night before) is current.
export function currentAndNext(today: PrayerDay, secondsOfDay: number, tomorrow?: PrayerDay) {
  let currentIndex = -1
  PRAYER_NAMES.forEach((name, i) => {
    if (toSeconds(today.times[name]) <= secondsOfDay) currentIndex = i
  })
  const current: PrayerName = currentIndex === -1 ? 'Isha' : PRAYER_NAMES[currentIndex]

  if (currentIndex < PRAYER_NAMES.length - 1) {
    const next = PRAYER_NAMES[currentIndex + 1]
    return { current, next, secondsUntilNext: toSeconds(today.times[next]) - secondsOfDay }
  }
  // After Isha: next is tomorrow's Fajr
  const fajr = toSeconds((tomorrow ?? today).times.Fajr)
  return { current, next: 'Fajr' as PrayerName, secondsUntilNext: 24 * 3600 - secondsOfDay + fajr }
}
