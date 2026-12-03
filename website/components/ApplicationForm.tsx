'use client';

import Link from 'next/link';
import { useId, useRef, useState, type FormEvent } from 'react';
import { Select } from '@base-ui/react/select';
import { ArrowLink } from '@/components/pc';
import { hrEmail } from '@/lib/contact';

// Online application (Figma 18b · Apply for a role). The CV goes straight to the
// private "job-applications" bucket; the answers go to submit_job_application(),
// which adds the candidate to HR › Recruitment in the dashboard.

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
const MAX_CV_BYTES = 10 * 1024 * 1024;
const cvTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const choices = {
  hours_preference: ['Full-time', 'Part-time', 'Bank or flexible', 'Not sure yet'],
  right_to_work: ['Yes', 'No'],
  dbs_update_service: ['Yes', 'No', 'Not sure'],
  driving_licence: ['Yes', 'No'],
} as const;
type ChoiceKey = keyof typeof choices;
type FieldKey = 'full_name' | 'email' | 'phone' | 'experience' | 'motivation' | 'cv' | 'consent' | ChoiceKey;
type Errors = Partial<Record<FieldKey, string>>;
type Status = 'idle' | 'sending' | 'sent' | 'error';

function ChoiceField({ id, label, name, value, onChange, error }: {
  id: string; label: string; name: ChoiceKey; value: string | null; onChange: (value: string | null) => void; error?: string;
}) {
  return (
    <div className="pc-field">
      <Select.Root value={value} onValueChange={(next) => onChange(next as string | null)}>
        <Select.Label className="pc-field-label">{label}</Select.Label>
        <Select.Trigger
          className="pc-select-trigger"
          data-field={name}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <Select.Value placeholder="Choose an option" />
          <Select.Icon className="pc-select-icon">
            <img src="/icons/chevron-down-navy.svg" alt="" width={13} height={9} />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="pc-select-positioner" sideOffset={6} alignItemWithTrigger={false}>
            <Select.Popup className="pc-select-popup">
              <Select.List>
                {choices[name].map((option) => (
                  <Select.Item className="pc-select-item" key={option} value={option}>
                    <Select.ItemText>{option}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {error ? <small className="pc-field-error" id={`${id}-error`}>{error}</small> : null}
    </div>
  );
}

function safeFileName(name: string) {
  return name.normalize('NFKD').replace(/[^\w.-]+/g, '_').replace(/^_+/, '').slice(-120) || 'cv';
}

async function uploadCv(file: File) {
  const path = `incoming/${crypto.randomUUID()}/${safeFileName(file.name)}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/job-applications/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': file.type, 'x-upsert': 'false' },
    body: file,
  });
  if (!response.ok) throw new Error('cv');
  return path;
}

export function ApplicationForm({ roleId, roleTitle }: { roleId: string; roleTitle: string }) {
  const formId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Record<ChoiceKey, string | null>>({
    hours_preference: null, right_to_work: null, dbs_update_service: null, driving_licence: null,
  });
  const [cv, setCv] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');
  const [firstName, setFirstName] = useState('');

  const id = (key: string) => `${formId}-${key}`;
  const describedBy = (key: FieldKey) => (errors[key] ? `${id(key)}-error` : undefined);
  const fieldError = (key: FieldKey) =>
    errors[key] ? <small className="pc-field-error" id={`${id(key)}-error`}>{errors[key]}</small> : null;

  function chooseCv(file: File | null) {
    if (!file) { setCv(null); return; }
    if (!cvTypes.includes(file.type)) { setErrors((e) => ({ ...e, cv: 'Attach a PDF or Word document.' })); return; }
    if (file.size > MAX_CV_BYTES) { setErrors((e) => ({ ...e, cv: 'Your CV must be 10 MB or smaller.' })); return; }
    setErrors((e) => ({ ...e, cv: undefined }));
    setCv(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    const next: Errors = {};
    if (value('full_name').length < 2) next.full_name = 'Please add your full name.';
    if (!emailPattern.test(value('email'))) next.email = 'Please add a valid email address.';
    if (value('phone').replace(/\D/g, '').length < 7) next.phone = 'Please add a phone number.';
    for (const key of Object.keys(choices) as ChoiceKey[]) if (!values[key]) next[key] = 'Please choose an option.';
    if (!value('experience')) next.experience = 'Please tell us about your experience, even if it is caring for family.';
    if (!value('motivation')) next.motivation = 'Please add a few lines.';
    if (data.get('consent') !== 'on') next.consent = 'Please agree so we can consider your application.';
    if (errors.cv) next.cv = errors.cv;
    setErrors(next);
    const first = Object.keys(next)[0];
    if (first) { form.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus(); return; }
    if (!SUPABASE_URL || !SUPABASE_KEY) { setStatus('error'); setMessage(''); return; }

    setStatus('sending');
    try {
      let cvPath: string | null = null;
      if (cv) {
        try { cvPath = await uploadCv(cv); } catch { setStatus('error'); setMessage('We could not upload your CV. Please try again, or send the form without it.'); return; }
      }
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_job_application`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          application: {
            role_id: roleId,
            full_name: value('full_name'),
            email: value('email'),
            phone: value('phone'),
            area: value('area'),
            hours_preference: values.hours_preference,
            start_when: value('start_when'),
            right_to_work: values.right_to_work,
            dbs_update_service: values.dbs_update_service,
            driving_licence: values.driving_licence,
            experience: value('experience'),
            qualifications: value('qualifications'),
            motivation: value('motivation'),
            cv_path: cvPath,
            cv_name: cv?.name ?? null,
            consent: true,
          },
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
        // Messages raised on purpose by submit_job_application are safe to show.
        const known = body?.code && ['P0002', '23505', '22023'].includes(body.code);
        setStatus('error');
        setMessage(known && body?.message ? body.message : '');
        return;
      }
      setFirstName(value('full_name').split(/\s+/)[0]);
      setStatus('sent');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setStatus('error');
      setMessage('');
    }
  }

  if (status === 'sent') {
    return (
      <div className="pc-apply-sent" role="status">
        <h2>Thank you, {firstName}. Your application is in.</h2>
        <p>
          We have received your application for {roleTitle}. Our HR team will
          read it and get back to you within 10 working days.
        </p>
        <ArrowLink href="/careers#roles">Back to current opportunities</ArrowLink>
      </div>
    );
  }

  return (
    <form className="pc-form pc-apply-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="pc-apply-section">
        <legend>About you</legend>
        <div className="pc-form-row">
          <div className="pc-field">
            <label htmlFor={id('full_name')}>Full name</label>
            <input id={id('full_name')} name="full_name" data-field="full_name" autoComplete="name" maxLength={120} placeholder="e.g. Sam Taylor" aria-invalid={errors.full_name ? true : undefined} aria-describedby={describedBy('full_name')} />
            {fieldError('full_name')}
          </div>
          <div className="pc-field">
            <label htmlFor={id('email')}>Email</label>
            <input id={id('email')} name="email" type="email" data-field="email" autoComplete="email" maxLength={200} placeholder="name@example.com" aria-invalid={errors.email ? true : undefined} aria-describedby={describedBy('email')} />
            {fieldError('email')}
          </div>
        </div>
        <div className="pc-form-row">
          <div className="pc-field">
            <label htmlFor={id('phone')}>Phone</label>
            <input id={id('phone')} name="phone" type="tel" data-field="phone" autoComplete="tel" maxLength={30} placeholder="e.g. 07700 900123" aria-invalid={errors.phone ? true : undefined} aria-describedby={describedBy('phone')} />
            {fieldError('phone')}
          </div>
          <div className="pc-field">
            <label htmlFor={id('area')}>Area you live in</label>
            <input id={id('area')} name="area" maxLength={80} placeholder="e.g. Tooting" />
          </div>
        </div>
      </fieldset>

      <fieldset className="pc-apply-section">
        <legend>The role</legend>
        <div className="pc-form-row">
          <div className="pc-field">
            <label htmlFor={id('role')}>Role you are applying for</label>
            <input id={id('role')} value={roleTitle} readOnly aria-readonly="true" />
          </div>
          <ChoiceField id={id('hours_preference')} name="hours_preference" label="Hours you are looking for" value={values.hours_preference} onChange={(v) => setValues((s) => ({ ...s, hours_preference: v }))} error={errors.hours_preference} />
        </div>
        <div className="pc-field">
          <label htmlFor={id('start_when')}>When could you start? (optional)</label>
          <input id={id('start_when')} name="start_when" maxLength={120} placeholder="e.g. Straight away, or from January" />
        </div>
      </fieldset>

      <fieldset className="pc-apply-section">
        <legend>Right to work and checks</legend>
        <small className="pc-apply-note">
          Every role needs an enhanced DBS check and two references. We arrange
          these with you if your application goes ahead.
        </small>
        <div className="pc-form-row">
          <ChoiceField id={id('right_to_work')} name="right_to_work" label="Do you have the right to work in the UK?" value={values.right_to_work} onChange={(v) => setValues((s) => ({ ...s, right_to_work: v }))} error={errors.right_to_work} />
          <ChoiceField id={id('dbs_update_service')} name="dbs_update_service" label="Are you on the DBS Update Service?" value={values.dbs_update_service} onChange={(v) => setValues((s) => ({ ...s, dbs_update_service: v }))} error={errors.dbs_update_service} />
        </div>
        <ChoiceField id={id('driving_licence')} name="driving_licence" label="Do you have a full UK driving licence?" value={values.driving_licence} onChange={(v) => setValues((s) => ({ ...s, driving_licence: v }))} error={errors.driving_licence} />
      </fieldset>

      <fieldset className="pc-apply-section">
        <legend>Your experience</legend>
        <div className="pc-field">
          <label htmlFor={id('experience')}>Tell us about your experience in care or support work</label>
          <textarea id={id('experience')} name="experience" data-field="experience" rows={5} maxLength={3000} placeholder="Paid or unpaid, including caring for family. No experience is fine for Support Worker roles." aria-invalid={errors.experience ? true : undefined} aria-describedby={describedBy('experience')} />
          {fieldError('experience')}
        </div>
        <div className="pc-field">
          <label htmlFor={id('qualifications')}>Qualifications (optional)</label>
          <input id={id('qualifications')} name="qualifications" maxLength={500} placeholder="e.g. Care Certificate, Level 3 Diploma in Health and Social Care" />
        </div>
        <div className="pc-field">
          <label htmlFor={id('motivation')}>Why would you like to work at Pearl Connexions?</label>
          <textarea id={id('motivation')} name="motivation" data-field="motivation" rows={4} maxLength={2000} placeholder="A few lines are enough." aria-invalid={errors.motivation ? true : undefined} aria-describedby={describedBy('motivation')} />
          {fieldError('motivation')}
        </div>
      </fieldset>

      <fieldset className="pc-apply-section">
        <legend>Your CV (optional)</legend>
        <div
          className="pc-upload"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); chooseCv(event.dataTransfer.files?.[0] ?? null); }}
        >
          <div className="pc-upload-text">
            <strong>{cv ? cv.name : 'Attach your CV'}</strong>
            <small>{cv ? `${(cv.size / 1024 / 1024).toFixed(1)} MB` : 'PDF or Word, up to 10 MB. Drag it here or choose a file.'}</small>
          </div>
          <div className="pc-upload-actions">
            <label className="pc-button pc-button-outline" htmlFor={id('cv')} data-field="cv">
              {cv ? 'Replace file' : 'Choose file'}
            </label>
            {cv ? (
              <button type="button" className="pc-upload-remove" onClick={() => { setCv(null); if (fileInput.current) fileInput.current.value = ''; }}>
                Remove
              </button>
            ) : null}
          </div>
          <input
            ref={fileInput}
            id={id('cv')}
            className="sr-only"
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => chooseCv(event.target.files?.[0] ?? null)}
            aria-describedby={describedBy('cv')}
          />
        </div>
        {fieldError('cv')}
      </fieldset>

      <div className="pc-apply-send">
        <label className="pc-checkbox">
          <input type="checkbox" name="consent" data-field="consent" aria-invalid={errors.consent ? true : undefined} aria-describedby={describedBy('consent')} />
          <small>
            I agree that Pearl Connexions can use these details to consider my
            application, as set out in the <Link href="/privacy-notice">privacy notice</Link>.
          </small>
        </label>
        {fieldError('consent')}
        <div>
          <button className="pc-button" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Send application'}
          </button>
        </div>
        <div className="pc-form-status" role="status" aria-live="polite">
          {status === 'error' ? (
            message || (
              <>
                We could not send your application just now. Please try again,
                or email <a href={`mailto:${hrEmail}`}>{hrEmail}</a>.
              </>
            )
          ) : null}
        </div>
        <small className="pc-apply-help">
          Questions about a role? Email <a href={`mailto:${hrEmail}`}>{hrEmail}</a>.
        </small>
      </div>
    </form>
  );
}
