// Printable monthly prayer calendar (PDF) in the style of the NOI Prayer Schedule:
// one Islamic month on a landscape page, each day showing the solar date (white box),
// the lunar date (black box) and the six prayer times.
//
// jsPDF is loaded only when someone downloads, so it does not slow down the page.

import {
  HIJRI_MONTHS,
  PRAYER_NAMES,
  PrayerDay,
  PrayerLocation,
  PrayerSettings,
  fetchHijriMonth,
  gregorianMonthName
} from '@/lib/prayer-times'

// Fixed wording printed on every calendar. Edit here to change it.
const TEXT = {
  bismillah: 'IN THE NAME OF ALLAH, THE BENEFICENT, THE MERCIFUL',
  topQuote:
    '"Recite that which has been revealed to thee of the Book and keep up prayer. Surely prayer keeps (one) away from indecency and evil; and certainly the remembrance of Allah is the greatest (force). And Allah knows what you do." The Holy Quran (29:45)',
  bottomQuote:
    '"We must study the words and the different positions taken by the Muslim in his daily prayer. This helps us to understand better the true way to worship Allah God."',
  bottomQuoteSource: '~The Honorable Elijah Muhammad (Message to the Blackman pg. 139)',
  jumuah:
    "Please join us at NOI.ORG every Friday for Salat-ul-Jumu'ah (Congregational Prayer Services) at 1PM CST",
  social: 'Follow us on X @MosqueMaryam',
  footer:
    'MOSQUE MARYAM NATIONAL CENTER OF THE NATION OF ISLAM  *  7351 SOUTH STONY ISLAND AVE. CHICAGO, IL. 60649  *  773.324.6000  *  NOI.ORG'
}

const LOGO_URL = '/prayer-calendar/noi-logo.png' // 208 x 83
const CALLIGRAPHY_URL = '/prayer-calendar/bismillah.jpg' // 144 x 135

const LABELS: Record<(typeof PRAYER_NAMES)[number], string> = {
  Fajr: 'FAJR',
  Sunrise: 'SUNRISE',
  Dhuhr: 'THUHR',
  Asr: 'ASR',
  Maghrib: 'MAGHRIB',
  Isha: 'ISHA'
}

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

// "18:15" -> "6:15" (the calendar leaves off AM/PM, like the printed schedule)
function shortTime(time: string) {
  const [h, m] = time.split(':').map(Number)
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}:${String(m).padStart(2, '0')}`
}

// "SEPTEMBER / OCTOBER 2026", or "DECEMBER 2026 / JANUARY 2027" across a new year
function solarTitle(days: PrayerDay[]) {
  const first = days[0].gregorian
  const last = days[days.length - 1].gregorian
  const name = (m: number) => gregorianMonthName(m).toUpperCase()
  if (first.month === last.month && first.year === last.year) return `${name(first.month)} ${first.year}`
  if (first.year === last.year) return `${name(first.month)} / ${name(last.month)} ${first.year}`
  return `${name(first.month)} ${first.year} / ${name(last.month)} ${last.year}`
}

export function hijriMonthTitle(hijriYear: number, hijriMonth: number) {
  return `${HIJRI_MONTHS[hijriMonth - 1]} ${hijriYear}`
}

async function loadImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function fileName(title: string, location: PrayerLocation) {
  const slug = (s: string) =>
    s
      .normalize('NFKD')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
  return `Prayer-Schedule-${slug(title)}-${slug(location.name)}.pdf`
}

export async function downloadPrayerCalendar(
  location: PrayerLocation,
  settings: PrayerSettings,
  hijriYear: number,
  hijriMonth: number
) {
  const [{ jsPDF }, days, logo, calligraphy] = await Promise.all([
    import('jspdf'),
    fetchHijriMonth(location, settings, hijriYear, hijriMonth),
    loadImage(LOGO_URL),
    loadImage(CALLIGRAPHY_URL)
  ])
  if (!days.length) throw new Error('No prayer times for this month')

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter' })
  const pageW = doc.internal.pageSize.getWidth() // 792
  const pageH = doc.internal.pageSize.getHeight() // 612

  const X = 24
  const W = pageW - X * 2
  const TOP = 28
  const BOTTOM = pageH - 28
  const black = () => doc.setFillColor(0, 0, 0)
  const white = () => doc.setFillColor(255, 255, 255)
  doc.setDrawColor(0, 0, 0)
  doc.setLineWidth(0.6)

  // ---- Header: logo | Bismillah + Quran quote | calligraphy ----
  const headerH = 54
  const sideW = 118
  const callW = 104
  const midX = X + sideW
  const midW = W - sideW - callW
  doc.rect(X, TOP, W, headerH)
  doc.line(midX, TOP, midX, TOP + headerH)
  doc.line(midX + midW, TOP, midX + midW, TOP + headerH)
  if (logo) {
    const h = 40
    const w = (h * 208) / 83
    doc.addImage(logo, 'PNG', X + (sideW - w) / 2, TOP + (headerH - h) / 2, w, h)
  }
  if (calligraphy) {
    const h = 46
    const w = (h * 144) / 135
    doc.addImage(calligraphy, 'JPEG', midX + midW + (callW - w) / 2, TOP + (headerH - h) / 2, w, h)
  }
  black()
  doc.rect(midX, TOP, midW, 13, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.text(TEXT.bismillah, midX + midW / 2, TOP + 9.5, { align: 'center', charSpace: 2.2 })
  doc.setTextColor(0, 0, 0)
  doc.setFont('helvetica', 'bolditalic')
  doc.setFontSize(8)
  const quoteLines = doc.splitTextToSize(TEXT.topQuote, midW - 16)
  doc.text(quoteLines, midX + midW / 2, TOP + 13 + (headerH - 13) / 2 - ((quoteLines.length - 1) * 9.5) / 2 + 3, {
    align: 'center',
    lineHeightFactor: 1.2
  })

  // ---- Title row: solar months | Islamic month ----
  const titleY = TOP + headerH
  const titleH = 22
  const splitW = W * 0.465
  doc.rect(X, titleY, W, titleH)
  black()
  doc.rect(X + splitW, titleY, W - splitW, titleH, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(solarTitle(days), X + 10, titleY + 16)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.text(`Times for ${location.name}`, X + splitW - 6, titleY + 15, { align: 'right' })
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(15)
  doc.text(hijriMonthTitle(hijriYear, hijriMonth), X + splitW + (W - splitW) / 2, titleY + 16, { align: 'center' })

  // ---- Weekday row ----
  const colW = W / 7
  const weekY = titleY + titleH
  const weekH = 18
  black()
  doc.rect(X, weekY, W, weekH, 'F')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  WEEKDAYS.forEach((d, i) => {
    doc.text(d, X + colW * i + colW / 2, weekY + 13, { align: 'center', charSpace: 2.5 })
  })
  doc.setTextColor(0, 0, 0)

  // ---- Bottom band and footer sizes (drawn after the grid) ----
  const footerH = 15
  const bandH = 60
  const bandY = BOTTOM - footerH - bandH

  // ---- Day grid ----
  const g0 = days[0].gregorian
  const offset = new Date(Date.UTC(g0.year, g0.month - 1, g0.day)).getUTCDay()
  const rows = Math.ceil((offset + days.length) / 7)
  const gridY = weekY + weekH
  const rowH = (bandY - gridY) / rows
  const numW = 27
  const numSize = Math.min(17, rowH * 0.26)
  const lineH = (rowH - 4) / 6
  const timeSize = Math.min(8, lineH * 0.8)

  days.forEach((day, i) => {
    const slot = offset + i
    const cx = X + (slot % 7) * colW
    const cy = gridY + Math.floor(slot / 7) * rowH
    const half = rowH / 2

    doc.rect(cx, cy, colW, rowH)
    black()
    doc.rect(cx, cy + half, numW, half, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(numSize)
    doc.text(String(day.gregorian.day), cx + numW / 2, cy + half / 2 + numSize * 0.35, { align: 'center' })
    doc.setTextColor(255, 255, 255)
    doc.text(String(day.hijri.day), cx + numW / 2, cy + half + half / 2 + numSize * 0.35, { align: 'center' })
    doc.setTextColor(0, 0, 0)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(timeSize)
    PRAYER_NAMES.forEach((name, j) => {
      const ty = cy + 2 + lineH * j + lineH / 2 + timeSize * 0.35
      doc.text(LABELS[name], cx + numW + (colW - numW) * 0.58, ty, { align: 'right' })
      doc.text(shortTime(day.times[name]), cx + colW - 5, ty, { align: 'right' })
    })
  })

  // ---- Bottom band: how to read | quote | Jumu'ah ----
  const howW = 118
  const infoW = 236
  const quoteX = X + howW
  const quoteW = W - howW - infoW
  doc.rect(X, bandY, W, bandH)
  black()
  doc.rect(quoteX, bandY, quoteW, bandH, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.5)
  doc.text(['HOW TO', 'READ THIS', 'CALENDAR'], X + 36, bandY + 11, { align: 'center', lineHeightFactor: 1.25 })
  doc.setFontSize(30)
  doc.text('?', X + 88, bandY + 32, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(5.5)
  doc.rect(X + 8, bandY + 39, 6, 6)
  doc.text('White Box = Solar Calendar', X + 18, bandY + 44)
  black()
  doc.rect(X + 8, bandY + 49, 6, 6, 'F')
  doc.text('Black Box = Lunar Calendar', X + 18, bandY + 54)

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(8)
  const bottomLines = [...doc.splitTextToSize(TEXT.bottomQuote, quoteW - 20), TEXT.bottomQuoteSource]
  doc.text(bottomLines, quoteX + quoteW / 2, bandY + bandH / 2 - ((bottomLines.length - 1) * 9.6) / 2 + 3, {
    align: 'center',
    lineHeightFactor: 1.2
  })
  doc.setTextColor(0, 0, 0)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  const infoLines = [...doc.splitTextToSize(TEXT.jumuah, infoW - 10), TEXT.social]
  doc.text(infoLines, quoteX + quoteW + infoW / 2, bandY + bandH / 2 - ((infoLines.length - 1) * 10.8) / 2 + 3, {
    align: 'center',
    lineHeightFactor: 1.2
  })

  // ---- Footer ----
  doc.rect(X, BOTTOM - footerH, W, footerH)
  doc.setFontSize(8.5)
  doc.text(TEXT.footer, X + W / 2, BOTTOM - 4.5, { align: 'center' })

  // Outer frame
  doc.setLineWidth(1.4)
  doc.rect(X, TOP, W, BOTTOM - TOP)

  doc.save(fileName(hijriMonthTitle(hijriYear, hijriMonth), location))
}
