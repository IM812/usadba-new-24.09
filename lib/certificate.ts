/** Секретная часть адреса из QR-кода. После рассылки не менять: старые QR перестанут открываться. */
export const CERTIFICATE_KEY = 'm7k4x2'

export const certificate = {
  title: 'Сертификат на скидку',
  /** Размер скидки, например «10%». Пока null, на сертификате написано «Индивидуальная скидка». */
  amount: '15%' as string | null,
} as const

export const phoneDigits = (phone: string) => phone.replace(/\D/g, '')

/** Номер — последние 4 цифры телефона: гостя легко найти без базы сертификатов. */
export const certificateNumber = (phone: string) => phoneDigits(phone).slice(-4)

export const isCertificateNumber = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}$/.test(value)
