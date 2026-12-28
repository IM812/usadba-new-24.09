import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { certificate, certificateNumber, phoneDigits } from '@/lib/certificate'
import { CERTIFICATE_KEY } from '@/lib/certificate-access'

const REPEAT_WINDOW_MS = 10 * 60_000
const IP_WINDOW_MS = 10 * 60_000
const IP_LIMIT = 8

// Память процесса: хватает, чтобы не засыпать Telegram повторами одного гостя и спамом с одного адреса.
const recentGuests = new Map<string, number>()
const ipHits = new Map<string, number[]>()

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function tooManyFromIp(ip: string, now: number) {
  const hits = (ipHits.get(ip) ?? []).filter((t) => now - t < IP_WINDOW_MS)
  hits.push(now)
  ipHits.set(ip, hits)
  return hits.length > IP_LIMIT
}

function forgetOldEntries(now: number) {
  for (const [key, at] of recentGuests) {
    if (now - at > REPEAT_WINDOW_MS) recentGuests.delete(key)
  }
  for (const [ip, hits] of ipHits) {
    if (hits.every((t) => now - t > IP_WINDOW_MS)) ipHits.delete(ip)
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const key = typeof body?.key === 'string' ? body.key : ''
  const surname = typeof body?.surname === 'string' ? body.surname.trim().slice(0, 60) : ''
  const phone = typeof body?.phone === 'string' ? body.phone.trim().slice(0, 25) : ''
  const digits = phoneDigits(phone)

  if (key !== CERTIFICATE_KEY) {
    return NextResponse.json({ ok: false }, { status: 404 })
  }
  if (!surname || digits.length < 10 || digits.length > 15) {
    return NextResponse.json({ ok: false, error: 'invalid_fields' }, { status: 400 })
  }

  const now = Date.now()
  forgetOldEntries(now)

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
  if (tooManyFromIp(ip, now)) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }

  const guestKey = `${surname.toLowerCase()}|${digits}`
  if (recentGuests.has(guestKey)) {
    return NextResponse.json({ ok: true, repeated: true })
  }
  recentGuests.set(guestKey, now)

  try {
    const supabase = createServiceClient()
    const { data: settings } = await supabase
      .from('settings')
      .select('telegram_bot_token, telegram_chat_id')
      .eq('id', 1)
      .single()

    const token = settings?.telegram_bot_token ?? ''
    const chatId = settings?.telegram_chat_id ?? ''
    if (!token || !chatId) {
      console.error('[certificate] telegram is not configured')
      return NextResponse.json({ ok: true, sent: false })
    }

    const text = [
      '🎁 <b>Открыт сертификат на скидку</b>',
      '',
      `👤 Фамилия: <b>${escapeHtml(surname)}</b>`,
      `📞 Телефон: <b>${escapeHtml(phone)}</b>`,
      `🔢 Номер сертификата: <b>${certificateNumber(phone)}</b>`,
      certificate.amount ? `💸 Скидка: <b>${escapeHtml(certificate.amount)}</b>` : null,
      '',
      'Гость только открыл сертификат. Заявка на даты придёт отдельным сообщением.',
    ]
      .filter((line) => line !== null)
      .join('\n')

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    })
    if (!res.ok) {
      recentGuests.delete(guestKey)
      console.error('[certificate] telegram error:', res.status)
      return NextResponse.json({ ok: true, sent: false })
    }
    return NextResponse.json({ ok: true, sent: true })
  } catch (err) {
    recentGuests.delete(guestKey)
    console.error('[certificate] unexpected error:', err)
    return NextResponse.json({ ok: true, sent: false })
  }
}
