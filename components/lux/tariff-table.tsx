import { formatMoney } from "@/lib/rates"
import { nightsWord } from "@/lib/availability"
import {
  pricesForYear,
  tariffCategories,
  tariffIndexation,
  tariffSpecials,
} from "@/lib/tariff-calendar"

const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]

function formatDay(iso: string) {
  const [, m, d] = iso.split("-").map(Number)
  return `${d} ${MONTHS[m - 1]}`
}

export function TariffTable({ year }: { year: string }) {
  const prices = pricesForYear(year)
  const seasonal = tariffCategories.filter((c) => prices[c.name]?.weekday)
  const events = tariffCategories.filter((c) => prices[c.name]?.night)
  const specials = tariffSpecials.filter((s) => s.from.startsWith(year))

  return (
    <div className="flex flex-col gap-10">
      <div className="overflow-hidden rounded-2xl border border-border">
        <div className="hidden grid-cols-[1.4fr_1fr_1fr_1fr] gap-6 border-b border-border bg-secondary/60 px-7 py-4 sm:grid">
          <span className="eyebrow text-muted-foreground">Сезон {year}</span>
          <span className="eyebrow text-muted-foreground">Вс–Чт</span>
          <span className="eyebrow text-muted-foreground">Пт и Сб</span>
          <span className="eyebrow text-muted-foreground">1 ночь Пт/Сб</span>
        </div>

        {seasonal.map((c) => {
          const p = prices[c.name]
          return (
            <div
              key={c.name}
              className="grid gap-2 border-b border-border px-4 py-4 min-[390px]:px-5 min-[390px]:py-5 sm:grid-cols-[1.4fr_1fr_1fr_1fr] sm:items-baseline sm:gap-6 sm:px-7 sm:py-6"
            >
              <div>
                <p className="font-display text-2xl font-semibold text-foreground">{c.name}</p>
                <p className="mt-1 text-[13px] text-muted-foreground">{c.months}</p>
              </div>
              <p className="font-display text-xl font-semibold text-accent sm:text-2xl">
                <span className="eyebrow mr-2 text-muted-foreground sm:hidden">Вс–Чт</span>
                {formatMoney(p.weekday ?? 0)} ₽
              </p>
              <p className="font-display text-xl font-semibold text-foreground sm:text-2xl">
                <span className="eyebrow mr-2 text-muted-foreground sm:hidden">Пт и Сб</span>
                {formatMoney(p.weekend ?? 0)} ₽
              </p>
              <p className="text-[15px] text-muted-foreground">
                <span className="eyebrow mr-2 sm:hidden">1 ночь Пт/Сб</span>
                {formatMoney(p.single ?? 0)} ₽ <span className="text-[13px]">(+{c.surcharge}%)</span>
              </p>
            </div>
          )
        })}

        {events.map((c) => (
          <div
            key={c.name}
            className="grid gap-2 border-b border-border bg-secondary/30 px-4 py-4 last:border-0 min-[390px]:px-5 min-[390px]:py-5 sm:grid-cols-[1.4fr_1fr_1fr_1fr] sm:items-baseline sm:gap-6 sm:px-7 sm:py-6"
          >
            <div>
              <p className="font-display text-2xl font-semibold text-foreground">{c.name}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">{c.months}</p>
            </div>
            <p className="font-display text-xl font-semibold text-accent sm:col-span-2 sm:text-2xl">
              {formatMoney(prices[c.name]?.night ?? 0)} ₽{" "}
              <span className="text-[13px] font-normal text-muted-foreground">за ночь, любой день</span>
            </p>
            <p className="text-[15px] text-muted-foreground">
              от {c.minNights} {nightsWord(c.minNights)}
            </p>
          </div>
        ))}
      </div>

      {specials.length > 0 ? (
        <div>
          <p className="eyebrow text-muted-foreground">Праздники и события {year}</p>
          <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {specials.map((s) => (
              <li key={`${s.from}-${s.name}`} className="flex items-baseline justify-between gap-4 border-t border-border pt-3">
                <span className="text-[15px] text-foreground">{s.name}</span>
                <span className="text-[13px] text-muted-foreground">
                  {formatDay(s.from)} — {formatDay(s.to)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-muted-foreground">
        <p>Выходными считаются ночи с пятницы на субботу и с субботы на воскресенье.</p>
        <p>
          Цена «1 ночь Пт/Сб» действует, только если бронируется одна выходная ночь. На праздники, ралли и
          Новый год наценки за одну ночь нет.
        </p>
        <p>На государственные праздники — цена выходного дня месяца, минимум 2 ночи.</p>
        <p>Тарифы ежегодно индексируются на {tariffIndexation}%. Точная сумма за ваши даты считается в календаре.</p>
      </div>
    </div>
  )
}
