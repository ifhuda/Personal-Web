import { Download, Printer } from "lucide-react";
import { useContent, formatMonth, formatPeriod, isExpired } from "../content.js";
import { SKILL_LEVELS } from "@shared/constants.js";

function Block({ title, children }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 md:grid-cols-[11rem_1fr] md:gap-10 print:break-inside-avoid">
      <h2 className="type-heading text-base">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function Resume() {
  const { profile, experience, clients, education, skills, certifications, cvUrl } = useContent();
  const certs = certifications.filter((c) => c.type === "certification" && !isExpired(c.expiryDate));
  return (
    <div className="page max-w-4xl pb-24 pt-14 sm:pt-20">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="type-display text-[clamp(2.2rem,5vw,3.6rem)]">{profile.name}</h1>
          <p className="type-heading mt-3 text-lg text-signal">{profile.title}</p>
          <p className="mt-3 text-sm text-fog">
            {[profile.contact.location, profile.contact.email].filter(Boolean).join("   /   ")}
          </p>
        </div>
        <div className="no-print flex gap-2">
          {cvUrl && (
            <a href={cvUrl} download className="btn-primary">
              <Download size={16} aria-hidden="true" /> Download PDF
            </a>
          )}
          <button type="button" onClick={() => window.print()} className="btn-ghost">
            <Printer size={16} aria-hidden="true" /> Print
          </button>
        </div>
      </header>

      <div className="mt-12">
        <Block title="Summary">
          <p className="max-w-prose">{profile.intro || profile.headline}</p>
        </Block>

        <Block title="Experience">
          <ul className="space-y-8">
            {experience.map((e) => (
              <li key={e.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="font-medium">
                    {[e.position, e.company].filter(Boolean).join(", ")}
                  </h3>
                  <p className="text-sm text-fog">{formatPeriod(e.startDate, e.endDate)}</p>
                </div>
                {e.location && <p className="text-sm text-fog">{e.location}</p>}
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm marker:text-fog">
                  {[...e.responsibilities, ...e.achievements].map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Block>

        {clients.length > 0 && (
          <Block title="Client projects">
            <ul className="space-y-2 text-sm">
              {clients.map((c) => (
                <li key={c.id}>
                  <span className="font-medium">
                    {c.client}
                    {c.segment && ` (${c.segment.toLowerCase()})`}
                  </span>
                  <span className="text-fog"> — {c.work}</span>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block title="Education">
          <ul className="space-y-4">
            {education.map((e) => (
              <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <div>
                  <h3 className="font-medium">{e.institution}</h3>
                  <p className="text-sm text-fog">{[e.degree, e.major].filter(Boolean).join(", ")}</p>
                </div>
                <p className="text-sm text-fog">{e.graduationYear}</p>
              </li>
            ))}
          </ul>
        </Block>

        <Block title="Skills">
          <dl className="space-y-3 text-sm">
            {skills.categories.map((c) => {
              const items = skills.items.filter((s) => s.category === c.id && s.level >= 3);
              if (!items.length) return null;
              return (
                <div key={c.id} className="grid gap-1 sm:grid-cols-[13rem_1fr]">
                  <dt className="text-fog">{c.name}</dt>
                  <dd>{items.map((s) => s.name).join(", ")}</dd>
                </div>
              );
            })}
          </dl>
          {profile.strengths.length > 0 && (
            <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[13rem_1fr]">
              <dt className="text-fog">Professional</dt>
              <dd>{profile.strengths.join(", ")}</dd>
            </dl>
          )}
          <p className="mt-4 text-xs text-fog">
            Listed: skills at “{SKILL_LEVELS[3]}” level or above. The full list is on the home page.
          </p>
        </Block>

        {certs.length > 0 && (
          <Block title="Certifications">
            <ul className="space-y-2 text-sm">
              {certs.map((c) => (
                <li key={c.id} className="flex flex-wrap justify-between gap-x-4">
                  <span>
                    {c.name} <span className="text-fog">({c.issuer})</span>
                  </span>
                  <span className="text-fog">
                    {formatMonth(c.issueDate)}
                    {c.expiryDate ? ` – ${formatMonth(c.expiryDate)}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>
    </div>
  );
}
