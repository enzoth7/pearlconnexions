import type { Metadata } from 'next';
import Link from 'next/link';
import { ApplicationForm } from '@/components/ApplicationForm';
import { ArrowLink } from '@/components/pc';
import { hrEmail } from '@/lib/contact';
import { getJobRoles } from '@/lib/site-data';

export const metadata: Metadata = {
  title: 'Apply for a role',
  description: 'Apply online for a role at Pearl Connexions. You can attach your CV.',
  robots: { index: false },
};

type ApplyPageProps = { searchParams: Promise<{ role?: string | string[] }> };

function closingDate(value: string) {
  return new Date(`${value}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Online application for one role (Figma 18b · Apply for a role). */
export default async function ApplyPage({ searchParams }: ApplyPageProps) {
  const { role: requested } = await searchParams;
  const roleId = Array.isArray(requested) ? requested[0] : requested;
  const role = (await getJobRoles()).find((item) => item.id === roleId);

  if (!role) {
    return (
      <main id="content">
        <section className="pc-legal-header">
          <div className="shell">
            <Link className="pc-back-link" href="/careers#roles">Back to current opportunities</Link>
            <h1>This role is not open</h1>
            <p className="pc-legal-intro">
              The role may have closed or the link may be incomplete. See the roles
              we are recruiting for now, or email <a href={`mailto:${hrEmail}`}>{hrEmail}</a>.
            </p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="content">
      <section className="pc-legal-header">
        <div className="shell">
          <Link className="pc-back-link" href="/careers#roles">Back to current opportunities</Link>
          <h1>Apply for {role.title}</h1>
          <p className="pc-legal-intro">
            Tell us a little about yourself. It takes about 10 minutes, and you
            can attach your CV if you have one.
          </p>
        </div>
      </section>

      <div className="shell pc-apply-body">
        <aside className="pc-apply-summary" aria-labelledby="apply-role-heading">
          <h2 id="apply-role-heading">{role.title}</h2>
          {role.summary ? <small className="pc-apply-summary-text">{role.summary}</small> : null}
          <dl>
            <div><dt>Location</dt><dd>{role.location || 'Across our South London homes'}</dd></div>
            <div><dt>Hours</dt><dd>{role.hours || 'To be confirmed'}</dd></div>
            <div><dt>Salary</dt><dd>{role.salary || 'To be confirmed'}</dd></div>
            <div><dt>Closes</dt><dd>{role.closingOn ? closingDate(role.closingOn) : 'Open'}</dd></div>
          </dl>
          {role.jobDescription ? (
            <ArrowLink href={role.jobDescription.url}>Read the job description</ArrowLink>
          ) : null}
        </aside>
        <section className="pc-apply-panel" aria-label="Application form">
          <ApplicationForm roleId={role.id} roleTitle={role.title} />
        </section>
      </div>
    </main>
  );
}
