/**
 * Переводит таблицу тарифов (data/tariffs.xlsx) в компактный JSON,
 * которым пользуется сайт: lib/tariff-calendar.json.
 *
 * Запуск после каждого обновления таблицы: `pnpm tariffs:build`.
 * Цены берутся из готовых листов-календарей 2027–2036 (колонки «Цена ночи»,
 * «1 ночь в выходные», «Мин. ночей»), поэтому все правила таблицы —
 * индексация, праздники, спецпериоды, Новый год — переносятся без пересчёта.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as XLSX from 'xlsx'

const root = path.resolve(import.meta.dirname, '..')
const SOURCE = path.join(root, 'data/tariffs.xlsx')
const OUT = path.join(root, 'lib/tariff-calendar.json')

const wb = XLSX.read(fs.readFileSync(SOURCE), { cellDates: true })
const rows = (name) => XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null })

const key = (d) => d.toISOString().slice(0, 10)
const num = (v) => {
  if (typeof v === 'number') return Math.round(v)
  const n = Number(String(v ?? '').replace(/[^\d.]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0
}
const KIND = { '': 'n', 'Новый год': 'y', Праздник: 'h', Ралли: 'r' }

const yearSheets = wb.SheetNames.filter((n) => /^20\d\d$/.test(n)).sort()
if (!yearSheets.length) throw new Error('В таблице нет листов-календарей по годам')

// Новый год 2026–2027 начинается 29.12.2026, а календарь — с 01.01.2027.
// Три декабрьские ночи берём из строки «Новый год 2026–2027» листа «Тарифы».
const tariffRows = rows('Тарифы')
const ny2026 = tariffRows.find((r) => String(r[0] ?? '').startsWith('Новый год 2026'))
const ny2026Price = num(ny2026?.[1])

const days = []
if (ny2026Price) {
  for (const d of ['2026-12-29', '2026-12-30', '2026-12-31']) {
    days.push({ date: d, price: ny2026Price, single: 0, min: 1, kind: 'y' })
  }
}

for (const sheet of yearSheets) {
  for (const r of rows(sheet).slice(5)) {
    if (!(r[0] instanceof Date)) continue
    const price = num(r[8])
    if (!price) throw new Error(`Нет цены ночи: ${sheet} ${key(r[0])}`)
    days.push({
      date: key(r[0]),
      price,
      single: num(r[9]),
      // «Не определён» в таблице — минимум не проверяется, значит 1 ночь
      min: typeof r[10] === 'number' ? r[10] : 1,
      kind: KIND[String(r[4] ?? '').trim()] ?? 'n',
    })
  }
}

days.sort((a, b) => a.date.localeCompare(b.date))
for (let i = 1; i < days.length; i++) {
  const prev = new Date(`${days[i - 1].date}T00:00:00Z`)
  prev.setUTCDate(prev.getUTCDate() + 1)
  if (key(prev) !== days[i].date) throw new Error(`Пропуск в календаре после ${days[i - 1].date}`)
}

// Категории сезонов и их описание — лист «Тарифы»
const header = tariffRows.findIndex((r) => r[0] === 'Категория')
const categories = []
for (const r of tariffRows.slice(header + 1)) {
  if (!r[0]) break
  categories.push({
    name: String(r[0]).trim(),
    months: String(r[5] ?? '').trim(),
    surcharge: Math.round(Number(String(r[3] ?? '0').replace('%', '')) * (String(r[3]).includes('%') ? 1 : 100)),
    minNights: num(r[4]) || 1,
  })
}

// Цены по годам — лист «Прогноз_10_лет»: «Низкий · будни», «Низкий · выходные», «Низкий · 1 ночь», …
const forecast = rows('Прогноз_10_лет')
const fHeader = forecast.findIndex((r) => r[0] === 'Тариф')
const years = forecast[fHeader].slice(2).map((y) => String(y))
const yearly = Object.fromEntries(years.map((y) => [y, {}]))
const FIELD = { будни: 'weekday', выходные: 'weekend', '1 ночь': 'single', ночь: 'night' }
for (const r of forecast.slice(fHeader + 1)) {
  if (!r[0] || !String(r[0]).includes('·')) continue
  const [cat, kind] = String(r[0]).split('·').map((s) => s.trim())
  const field = FIELD[kind]
  if (!field) continue
  years.forEach((y, i) => {
    yearly[y][cat] ??= {}
    yearly[y][cat][field] = num(r[i + 2])
  })
}

// Утверждённые спецпериоды (праздники, ралли) — лист «Спецпериоды», только «Да»
const specials = []
for (const r of rows('Спецпериоды').slice(4)) {
  if (!(r[0] instanceof Date) || !(r[1] instanceof Date)) continue
  if (String(r[4] ?? '').trim() !== 'Да') continue
  specials.push({ from: key(r[0]), to: key(r[1]), type: String(r[2]).trim(), name: String(r[3]).trim() })
}

const settings = rows('Настройки')
const indexation = settings.find((r) => r[0] === 'Ежегодная индексация')?.[1]

// JSON попадает в клиентский бандл: ралли и внутренние правила учёта на сайт не выводим.
// Цены ночей ралли остаются в calendar.price и учитываются в расчёте.
const isRally = (s) => /ралли/i.test(s)
const publicCategories = categories
  .filter((c) => !isRally(c.name))
  .map((c) => ({ ...c, months: c.months.replace(/\s*вне ралли/gi, '').replace(/;\s*/g, ', ') }))
const publicYearly = Object.fromEntries(
  Object.entries(yearly).map(([year, byCategory]) => [
    year,
    Object.fromEntries(Object.entries(byCategory).filter(([name]) => !isRally(name))),
  ]),
)

const out = {
  indexation: typeof indexation === 'number' ? Math.round(indexation * 100) : num(indexation),
  categories: publicCategories,
  yearly: publicYearly,
  specials: specials.filter((s) => !isRally(s.type) && !isRally(s.name)),
  calendar: {
    from: days[0].date,
    to: days[days.length - 1].date,
    price: days.map((d) => d.price),
    single: days.map((d) => d.single),
    min: days.map((d) => d.min),
  },
}

fs.writeFileSync(OUT, JSON.stringify(out) + '\n')
console.log(`[tariffs] ${days.length} ночей ${out.calendar.from} … ${out.calendar.to}, спецпериодов: ${specials.length} → ${path.relative(root, OUT)}`)
