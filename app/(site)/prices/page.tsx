import type { Metadata } from "next"
import { Check } from "lucide-react"

import { PageHero } from "@/components/lux/page-hero"
import { BookingCta } from "@/components/lux/booking-cta"
import { BookButton } from "@/components/lux/book-button"
import { Container, Section, SectionHeading, Eyebrow, LuxLink, Divider } from "@/components/lux/ui"
import { TariffTable } from "@/components/lux/tariff-table"
import { getRates, formatMoney } from "@/lib/rates"
import { currentTariffYear, pricesForYear } from "@/lib/tariff-calendar"
import { extraGuestPolicy, includedInStay, secondFloorPolicy, spaSurcharge, waterEquipmentPolicy } from "@/lib/site"

export const metadata: Metadata = {
  title: "Цены и тарифы",
  description:
    "Стоимость аренды усадьбы целиком: актуальные сезонные тарифы, доступные даты и условия бронирования гостевого дома в Антропково.",
}

export const revalidate = 300

export default async function PricesPage() {
  const { settings } = await getRates()

  const tariffYear = currentTariffYear()
  const minPrice = Math.min(
    ...Object.values(pricesForYear(tariffYear))
      .map((p) => p.weekday ?? Infinity)
      .filter(Number.isFinite),
  )

  const rules = [
    { label: "Заезд", value: `с ${settings.check_in_time}` },
    { label: "Выезд", value: `до ${settings.check_out_time}` },
    { label: "Базовое размещение", value: `${settings.base_guests} гостей` },
    { label: "Максимум гостей", value: `${settings.max_guests} гостей` },
    { label: "Подтверждение", value: "после согласования" },
  ]

  return (
    <>
      <PageHero
        eyebrow="Цены"
        title={<>От {formatMoney(minPrice)} ₽ за дом целиком</>}
        lead="Вы арендуете усадьбу целиком. Цена зависит от сезона, дня недели и количества гостей; дополнительные услуги оплачиваются отдельно."
        image="/images/drive/house/terrace-table.webp"
        imageAlt="Терраса усадьбы среди золотых осенних сосен"
      />

      {/* Сезонные тарифы */}
      <Section tone="raised">
        <Container>
          <SectionHeading
            eyebrow="Тарифы по сезонам"
            title={`Стоимость за сутки в ${tariffYear} году`}
            lead="Цена указана за весь дом при базовом размещении. Цена каждой ночи зависит от сезона, дня недели, праздников и событий."
          />

          <div className="mt-8 min-[390px]:mt-10 sm:mt-14">
            <TariffTable year={tariffYear} />
          </div>

          <div className="mt-8 flex flex-col gap-3 text-[13px] leading-relaxed text-muted-foreground">
            <p>{extraGuestPolicy.label} (до {settings.max_guests} человек).</p>
            <p>{secondFloorPolicy.label}.</p>
            {settings.cleaning_fee > 0 ? (
              <p>Уборка после выезда — {formatMoney(settings.cleaning_fee)} ₽ единоразово.</p>
            ) : (
              <p>Уборка после выезда входит в стоимость — доплачивать ничего не нужно.</p>
            )}
            <p>{spaSurcharge.full}</p>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:mt-12 sm:flex-row sm:gap-4">
            <BookButton className="w-full sm:w-auto">Проверить даты</BookButton>
            <LuxLink href="/booking#calendar" variant="outline" className="w-full sm:w-auto">
              Календарь и расчёт
            </LuxLink>
          </div>
        </Container>
      </Section>

      {/* Что включено */}
      <Section>
        <Container>
          <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
            <div>
              <SectionHeading
                eyebrow="Что уже оплачено"
                title="Что входит в стоимость"
                lead="В базовую стоимость входит аренда дома целиком и перечисленные удобства. Дополнительные услуги считаются отдельно."
              />
              <Divider className="mt-10" />
              <div className="mt-6 flex max-w-md flex-col gap-2 text-[15px] leading-relaxed text-muted-foreground">
                <p>{extraGuestPolicy.label}.</p>
                <p>{secondFloorPolicy.label}.</p>
                <p>{spaSurcharge.full}</p>
                <p>{waterEquipmentPolicy}</p>
              </div>
            </div>

            <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {includedInStay.map((item) => (
                <li key={item} className="flex gap-3 border-t border-border pt-5">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                  <span className="text-[15px] leading-relaxed text-foreground/90">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>

      {/* Правила */}
      <Section tone="deep">
        <Container>
          <Eyebrow>Условия проживания</Eyebrow>
          <dl className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {rules.map((r) => (
              <div key={r.label} className="border-t border-border pt-5">
                <dt className="text-[13px] uppercase tracking-[0.14em] text-muted-foreground">
                  {r.label}
                </dt>
                <dd className="mt-2 font-display text-2xl font-semibold text-foreground">{r.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-12 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted-foreground">
            Если планируете приехать с питомцем или вам нужен нестандартный график заезда,
            сообщите об этом заранее — уточним условия до бронирования.
          </p>
        </Container>
      </Section>

      <BookingCta
        image="/images/drive/house/house-by-lake.webp"
        imageAlt="Бревенчатый дом усадьбы у лесного озера"
        title="Посчитаем ваши даты"
        lead="Откройте календарь — свободные дни и точная сумма появятся сразу."
      />
    </>
  )
}
