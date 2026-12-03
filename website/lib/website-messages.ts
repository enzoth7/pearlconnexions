// Saves a contact enquiry or a feedback message in the Pearl dashboard (Messages).
// The public key can only call submit_website_message(): it cannot read messages.

type WebsiteMessage = {
  kind: 'enquiry' | 'feedback';
  message: string;
  name?: string;
  email?: string;
  phone?: string;
  contact?: string;
  service?: string;
  area?: string;
};

/** True only when the database confirmed the message was stored. */
export async function saveWebsiteMessage(message: WebsiteMessage): Promise<boolean> {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
  if (!url || !key) return false;
  try {
    const response = await fetch(`${url}/rest/v1/rpc/submit_website_message`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
      cache: 'no-store',
    });
    if (!response.ok) console.error('submit_website_message failed', response.status);
    return response.ok;
  } catch {
    console.error('submit_website_message could not reach the database');
    return false;
  }
}
