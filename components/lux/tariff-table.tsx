import { formatMoney } from "@/lib/rates"
import { pricesForYear } from "@/lib/tariff-calendar"

const SEASONS = [
  { name: "Низкий", title: "Зима", period: "10 января — 31 марта" },
  { name: "Средний", title: "Межсезонье", period: "Апрель, октябрь — декабрь" },
  { name: "Повышенный", title: "Весна и осень", period: "Май, сентябрь" },
  { name: "Высокий", title: "Лето", period: "Июнь — август" },
]

export function TariffTable({ year }: { year: string }) {
  const prices = pricesForYear(year)
  const seasons = SEASONS.filter((s) => prices[s.name])

  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="hidden grid-cols-[1.4fr_1fr_1fr] gap-6 border-b border-border bg-secondary/60 px-7 py-4 sm:grid">
        <span className="eyebrow text-muted-foreground">Сезон</span>
        <span className="eyebrow text-muted-foreground">Будни</span>
        <span className="eyebrow text-muted-foreground">Выходные</span>
      </div>

      {seasons.map((label) => {
        const p = prices[label.name]
        return (
          <div
            key={label.name}
            className="grid gap-2 border-b border-border px-4 py-4 last:border-0 min-[390px]:px-5 min-[390px]:py-5 sm:grid-cols-[1.4fr_1fr_1fr] sm:items-baseline sm:gap-6 sm:px-7 sm:py-6"
          >
            <div>
              <p className="font-display text-2xl font-semibold text-foreground">{label.title}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">{label.period}</p>
            </div>
            <p className="font-display text-xl font-semibold text-accent sm:text-2xl">
              <span className="eyebrow mr-2 text-muted-foreground sm:hidden">Будни</span>
              {formatMoney(p.weekday ?? 0)} ₽
            </p>
            <p className="font-display text-xl font-semibold text-foreground sm:text-2xl">
              <span className="eyebrow mr-2 text-muted-foreground sm:hidden">Выходные</span>
              {formatMoney(p.weekend ?? 0)} ₽
            </p>
          </div>
        )
      })}
    </div>
  )
}
