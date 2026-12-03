import { NextResponse } from 'next/server';
import { saveWebsiteMessage } from '@/lib/website-messages';

type ContactPayload = {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  description?: unknown;
  phone?: unknown;
  service?: unknown;
  area?: unknown;
  trap?: unknown;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  let payload: ContactPayload;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid request body.' },
      { status: 400 },
    );
  }

  // Hidden field people never see: automated senders fill it in.
  if (payload.trap) return NextResponse.json({ ok: true });

  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const subject =
    typeof payload.subject === 'string' ? payload.subject.trim() : '';
  const description =
    typeof payload.description === 'string' ? payload.description.trim() : '';
  // Optional fields from the Contact page enquiry form.
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const service = typeof payload.service === 'string' ? payload.service.trim() : '';
  const area = typeof payload.area === 'string' ? payload.area.trim() : '';

  if (
    !name ||
    name.length > 100 ||
    !emailPattern.test(email) ||
    email.length > 254 ||
    !subject ||
    subject.length > 160 ||
    !description ||
    description.length > 5000 ||
    phone.length > 40 ||
    service.length > 60 ||
    area.length > 100
  ) {
    return NextResponse.json(
      { ok: false, error: 'Please check the submitted fields.' },
      { status: 400 },
    );
  }

  // Kept in the dashboard (Messages). An email notice can be added here once
  // Pearl has a sending domain; the message must never depend on that email.
  const saved = await saveWebsiteMessage({
    kind: 'enquiry', name, email, phone, service, area, message: description,
  });
  return saved
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ ok: false, code: 'NOT_SAVED' }, { status: 503 });
}
