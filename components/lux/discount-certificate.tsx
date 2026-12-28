"use client"

import type React from "react"
import { useRef, useState } from "react"
import Image from "next/image"
import { CalendarDays } from "lucide-react"
import { useBooking } from "@/components/lux/booking-provider"
import { LuxButton } from "@/components/lux/ui"
import { certificate, certificateNumber, phoneDigits } from "@/lib/certificate"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

type Guest = { surname: string; phone: string }

const inputClass =
  "mt-1 h-12 w-full rounded-none border-b-2 border-background/35 bg-transparent font-display text-xl font-bold text-background outline-none transition-colors placeholder:font-medium placeholder:text-background/55 focus:border-background"

function WaveLine() {
  return (
    <svg aria-hidden="true" className="h-3 w-full text-background/45">
      <defs>
        <pattern id="certificate-wave" width="40" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 6 Q10 -2 20 6 T40 6" fill="none" stroke="currentColor" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="100%" height="12" fill="url(#certificate-wave)" />
    </svg>
  )
}

export function DiscountCertificate({ accessKey }: { accessKey: string }) {
  const { openBooking } = useBooking()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const [surname, setSurname] = useState("")
  const [phone, setPhone] = useState("")
  const [phoneError, setPhoneError] = useState(false)
  const [guest, setGuest] = useState<Guest | null>(null)

  const issue = (e: React.FormEvent) => {
    e.preventDefault()
    if (phoneDigits(phone).length < 10) {
      setPhoneError(true)
      document.getElementById("certificate-phone")?.focus()
      return
    }
    const issued = { surname: surname.trim(), phone: phone.trim() }
    setGuest(issued)
    // Сертификат показываем сразу: уведомление владельцу не должно задерживать гостя.
    fetch("/api/certificate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: accessKey, ...issued }),
      keepalive: true,
    }).catch(() => {})
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }

  const number = guest ? certificateNumber(guest.phone) : ""

  return (
    <div className="flex w-full max-w-md flex-col gap-5">
      <article className="rounded-3xl bg-foreground p-5 text-background shadow-elev-2 sm:p-7">
        <div className="relative aspect-[4/3] overflow-hidden bg-background [clip-path:polygon(50%_0,100%_32%,100%_100%,0_100%,0_32%)]">
          <Image
            src="/images/drive/house/house-winter-night.webp"
            alt="Бревенчатый дом усадьбы зимней ночью"
            fill
            priority
            sizes="(max-width: 480px) 90vw, 400px"
            className={cn(
              "object-cover object-[42%_50%] transition-[filter,scale] duration-[1800ms] ease-out motion-reduce:transition-none",
              guest ? "scale-125 brightness-125" : "scale-110 brightness-[0.75] saturate-[0.85]",
            )}
          />
        </div>

        <p className="mt-5 text-center text-sm font-medium">{site.name}</p>
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="mt-1 text-balance text-center font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] outline-none"
        >
          {certificate.title}
        </h1>

        <div className="my-5">
          <WaveLine />
        </div>

        <div aria-live="polite">
          {guest ? (
            <div className="animate-in fade-in slide-in-from-bottom-3 duration-700 motion-reduce:animate-none">
              <p className="text-sm text-background/75">Выдан гостю</p>
              <p className="break-words font-display text-3xl font-extrabold tracking-[-0.03em]">
                {guest.surname}
              </p>
              <dl className="mt-5 flex items-end justify-between gap-4">
                <div>
                  <dt className="text-sm text-background/75">Ваша скидка</dt>
                  <dd
                    className={
                      certificate.amount
                        ? "font-display text-4xl font-extrabold leading-none tracking-[-0.03em]"
                        : "font-display text-xl font-bold leading-tight"
                    }
                  >
                    {certificate.amount ?? "Индивидуальная"}
                  </dd>
                </div>
                <div className="text-right">
                  <dt className="text-sm text-background/75">Номер</dt>
                  <dd className="font-display text-4xl font-extrabold leading-none tabular-nums tracking-[-0.03em]">
                    {number}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <form onSubmit={issue} className="flex flex-col gap-5">
              <div>
                <label htmlFor="certificate-surname" className="text-sm font-medium">
                  Фамилия
                </label>
                <input
                  id="certificate-surname"
                  autoComplete="family-name"
                  placeholder="Иванов"
                  required
                  pattern=".*\S.*"
                  title="Введите фамилию"
                  maxLength={60}
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="certificate-phone" className="text-sm font-medium">
                  Мобильный телефон
                </label>
                <input
                  id="certificate-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+7 900 000-00-00"
                  required
                  maxLength={25}
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value)
                    setPhoneError(false)
                  }}
                  aria-invalid={phoneError}
                  aria-describedby={phoneError ? "certificate-phone-error" : undefined}
                  className={inputClass}
                />
                {phoneError ? (
                  <p id="certificate-phone-error" className="mt-2 text-sm font-medium">
                    Введите номер полностью, вместе с кодом.
                  </p>
                ) : null}
              </div>
              <button
                type="submit"
                className="min-h-14 rounded-full bg-background px-6 text-base font-semibold text-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-background"
              >
                Получить сертификат
              </button>
            </form>
          )}
        </div>
      </article>

      {guest ? (
        <div className="flex flex-col gap-3 text-center">
          <LuxButton
            type="button"
            className="min-h-14 w-full"
            onClick={() => openBooking({ name: guest.surname, phone: guest.phone, certificate: number })}
          >
            <CalendarDays aria-hidden="true" className="size-5" />
            Выбрать даты
          </LuxButton>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            Или назовите нам номер сертификата по телефону. Сделайте снимок экрана, чтобы он был под рукой.
          </p>
          <button
            type="button"
            onClick={() => setGuest(null)}
            className="mx-auto min-h-11 px-4 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            Исправить данные
          </button>
        </div>
      ) : null}
    </div>
  )
}
