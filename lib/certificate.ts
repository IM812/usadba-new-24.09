const DISCOUNT_PERCENT = 15

export const certificate = {
  title: 'Сертификат на скидку',
  percent: DISCOUNT_PERCENT,
  amount: `${DISCOUNT_PERCENT}%` as string | null,
} as const

/** Сумма скидки по сертификату от итога заявки, в рублях. */
export const certificateDiscount = (total: number) => Math.round((total * certificate.percent) / 100)

export const phoneDigits = (phone: string) => phone.replace(/\D/g, '')

/** Номер — последние 4 цифры телефона: гостя легко найти без базы сертификатов. */
export const certificateNumber = (phone: string) => phoneDigits(phone).slice(-4)

export const isCertificateNumber = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}$/.test(value)
