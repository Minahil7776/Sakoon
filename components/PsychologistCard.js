import Link from "next/link";
import { fmtPKR } from "@/lib/options.mjs";
import { LANG_ABBR } from "@/lib/search";

const initials = (n) => n.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default function PsychologistCard({ p, profileBasePath = "/dashboard/psychologists" }) {
  const name = p.user.fullName;
  const degree = p.qualifications[0];
  const specs = p.specializations.map((s) => s.specialization.name);
  const href = `${profileBasePath}/${p.userId}`;

  return (
    <article className="c-card">
      <div className="c-card-top">
        <Link href={href} className="c-photo" aria-label={`View ${name}'s profile`}>
          {p.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.photoUrl} alt="" />
          ) : <span aria-hidden="true">{initials(name)}</span>}
          {p.acceptsInstant && <i className="c-live" title="Available now" />}
        </Link>
        <div className="c-card-id">
          <h3>
            <Link href={href}>{name}</Link>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1f7a73" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Verified">
              <circle cx="12" cy="12" r="9" /><path d="m8.5 12.3 2.4 2.4 4.6-5" />
            </svg>
          </h3>
          <p>{[p.title, p.institution, degree ? `${degree.title}, ${degree.institution}` : null].filter(Boolean).join(" · ")}</p>
        </div>
      </div>

      {p.bio && <p className="c-card-bio">{p.bio}</p>}

      <div className="c-tags">
        {specs.slice(0, 3).map((s) => <span key={s}>{s}</span>)}
        {specs.length > 3 && <span className="more">+{specs.length - 3}</span>}
      </div>

      <dl className="c-stats">
        <div><dt>Rating</dt><dd>Not rated</dd></div>
        <div><dt>Fee</dt><dd>{fmtPKR(p.consultationFee)}<small> / {p.sessionDuration} min</small></dd></div>
        <div><dt>Languages</dt><dd>{p.languages.map((l) => LANG_ABBR[l] ?? l).join(", ")}</dd></div>
      </dl>

      <Link href={href} className="c-btn solid">View profile</Link>
    </article>
  );
}
