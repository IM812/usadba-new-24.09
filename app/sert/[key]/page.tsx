import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { DiscountCertificate } from "@/components/lux/discount-certificate"
import { BookingProvider } from "@/components/lux/booking-provider"
import { CERTIFICATE_KEY } from "@/lib/certificate-access"
import { contacts } from "@/lib/site"

export const metadata: Metadata = {
  title: "Ваш сертификат на скидку",
  description: "Личный сертификат на скидку для гостей усадьбы в Антропково.",
  robots: { index: false, follow: false },
}

export default async function CertificatePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params
  if (key !== CERTIFICATE_KEY) notFound()

  return (
    <BookingProvider>
      <main className="flex min-h-svh flex-col items-center gap-6 px-4 pb-48 pt-6 sm:pt-10">
        <DiscountCertificate accessKey={key} />
        <p className="text-center text-sm leading-relaxed text-muted-foreground">
          Есть вопросы? Позвоните нам:{" "}
          <a
            href={contacts.phoneHref}
            className="whitespace-nowrap text-foreground underline underline-offset-4 hover:text-accent"
          >
            {contacts.phoneLabel}
          </a>
        </p>
      </main>
    </BookingProvider>
  )
}
