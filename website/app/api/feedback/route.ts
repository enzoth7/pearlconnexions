import { NextResponse } from 'next/server';
import { saveWebsiteMessage } from '@/lib/website-messages';

type FeedbackPayload = {
  name?: unknown;
  contact?: unknown;
  message?: unknown;
  trap?: unknown;
};

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export async function POST(request: Request) {
  let payload: FeedbackPayload;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }

  // Hidden field people never see: automated senders fill it in.
  if (payload.trap) return NextResponse.json({ ok: true });

  const name = text(payload.name);
  const contact = text(payload.contact);
  const message = text(payload.message);

  if (name.length > 100 || contact.length > 254 || !message || message.length > 5000) {
    return NextResponse.json(
      { ok: false, error: 'Please check the submitted fields.' },
      { status: 400 },
    );
  }

  // Kept in the dashboard (Messages). If it cannot be stored the form shows the
  // email and telephone alternatives, so a complaint is never lost silently.
  const saved = await saveWebsiteMessage({ kind: 'feedback', name, contact, message });
  return saved
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ ok: false, code: 'NOT_SAVED' }, { status: 503 });
}
