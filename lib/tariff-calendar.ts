import data from '@/lib/tariff-calendar.json'

/**
 * Утверждённый календарь тарифов 2027–2036 из data/tariffs.xlsx
 * (пересобирается командой `pnpm tariffs:build`).
 *
 * Для дат внутри календаря цена, наценка за одну ночь и минимальный срок
 * берутся только отсюда; вне его остаются тарифы из админки.
 */

export type TariffKind = 'regular' | 'newYear' | 'holiday' | 'rally'

export type TariffNight = {
  price: number
  /** Цена, если бронируют ровно одну ночь пт/сб; 0 — наценки нет. */
  singleNightPrice: number
  minNights: number
  kind: TariffKind
}

const KIND: Record<string, TariffKind> = { n: 'regular', y: 'newYear', h: 'holiday', r: 'rally' }

const [fromY, fromM, fromD] = data.calendar.from.split('-').map(Number)
const FROM_UTC = Date.UTC(fromY, fromM - 1, fromD)

export function getTariffNight(d: Date): TariffNight | null {
  const index = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - FROM_UTC) / 86_400_000)
  if (index < 0 || index >= data.calendar.price.length) return null
  return {
    price: data.calendar.price[index],
    singleNightPrice: data.calendar.single[index],
    minNights: data.calendar.min[index],
    kind: KIND[data.calendar.kind[index]] ?? 'regular',
  }
}

export const tariffCalendarRange = { from: data.calendar.from, to: data.calendar.to }

export type TariffCategory = (typeof data.categories)[number]
export type YearPrices = {
  weekday?: number
  weekend?: number
  single?: number
  night?: number
}

export const tariffCategories: TariffCategory[] = data.categories
export const tariffYears: string[] = Object.keys(data.yearly).sort()
export const tariffIndexation: number = data.indexation
export const tariffRules: string[] = data.rules
export const tariffSpecials: { from: string; to: string; type: string; name: string }[] = data.specials

export function pricesForYear(year: string): Record<string, YearPrices> {
  return (data.yearly as Record<string, Record<string, YearPrices>>)[year] ?? {}
}

/** Год, тарифы которого показывать сейчас: текущий, но не раньше первого года таблицы. */
export function currentTariffYear(now = new Date()): string {
  const y = String(now.getFullYear())
  if (tariffYears.includes(y)) return y
  return y < tariffYears[0] ? tariffYears[0] : tariffYears[tariffYears.length - 1]
}
