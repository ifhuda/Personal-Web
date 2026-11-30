import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Download, MapPin, MessageCircle, ShieldCheck, ExternalLink } from "lucide-react";
import { useContent, formatMonth, formatPeriod, isExpired } from "../content.js";
import { Section, SignalLevel, Tags, RichText, SocialIcon, Img, SKILL_ICON_MAP } from "../components/ui.jsx";
import { FeaturedProject, ProjectRow } from "../components/ProjectCard.jsx";
import Topology from "../components/Topology.jsx";
import Lightbox from "../components/Lightbox.jsx";
import { CERT_TYPES, SKILL_LEVELS } from "@shared/constants.js";

const AVAILABILITY_DOT = { open: "bg-ok", limited: "bg-warn", unavailable: "bg-fog" };

function Hero() {
  const { profile, projects, cvUrl } = useContent();
  const advpn = projects.items.find((p) => p.slug.includes("advpn")) || projects.items[0];
  return (
    <section className="page grid items-center gap-12 pb-16 pt-12 sm:pt-20 lg:grid-cols-12 lg:pb-24">
      <div className="lg:col-span-7">
        <div className="flex items-center gap-4">
          {profile.photo && (
            <img src={profile.photo} alt={`Portrait of ${profile.name}`} width="72" height="72" className="h-[72px] w-[72px] rounded-lg border border-line object-cover" />
          )}
          {profile.availability.label && (
            <p className="inline-flex items-center gap-2 text-sm text-fog">
              <span className={`h-2 w-2 rounded-full ${AVAILABILITY_DOT[profile.availability.status]}`} aria-hidden="true" />
              {profile.availability.label}
            </p>
          )}
        </div>
        <h1 className="type-display mt-8 text-[clamp(2.6rem,7vw,5.2rem)]">{profile.name}</h1>
        <p className="type-heading mt-4 text-xl text-signal sm:text-2xl">{profile.title}</p>
        <p className="mt-6 max-w-prose text-lg">{profile.headline}</p>
        {profile.intro && <p className="mt-3 max-w-prose text-fog">{profile.intro}</p>}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/projects" className="btn-primary">
            View projects
          </Link>
          {cvUrl && (
            <a href={cvUrl} download className="btn-ghost">
              <Download size={16} aria-hidden="true" /> Download CV
            </a>
          )}
          <a href="#contact" className="btn-ghost">
            Contact me
          </a>
        </div>
        <ul className="mt-8 flex gap-2">
          {profile.socials.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-10 w-10 place-items-center rounded border border-line text-fog hover:border-fog hover:text-mist">
                <SocialIcon platform={s.platform} size={18} />
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="lg:col-span-5">
        <div className="rounded-lg border border-line bg-panel/50 p-5 sm:p-6">
          <Topology projectSlug={advpn?.slug} />
        </div>
      </div>
    </section>
  );
}

function About() {
  const { profile } = useContent();
  return (
    <Section id="about" title="About" intro={profile.location}>
      <div className="grid gap-10 md:grid-cols-3">
        <RichText text={profile.about} className="max-w-prose md:col-span-2" />
        <div className="space-y-8 text-sm">
          {profile.focus.length > 0 && (
            <div>
              <h3 className="font-medium">Focus areas</h3>
              <ul className="mt-3 space-y-2 text-fog">
                {profile.focus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}
          {profile.strengths.length > 0 && (
            <div>
              <h3 className="font-medium">Working style</h3>
              <ul className="mt-3 space-y-2 text-fog">
                {profile.strengths.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

function Skills() {
  const { skills } = useContent();
  const groups = skills.categories
    .map((c) => ({ ...c, items: skills.items.filter((s) => s.category === c.id) }))
    .filter((g) => g.items.length);
  return (
    <Section
      id="skills"
      title="Technical skills"
      intro={
        <span className="flex flex-col gap-1.5">
          {[4, 3, 2, 1].map((l) => (
            <span key={l} className="flex items-center gap-2">
              <SignalLevel level={l} /> {SKILL_LEVELS[l]}
            </span>
          ))}
        </span>
      }
    >
      <div className="grid gap-x-10 gap-y-10 md:grid-cols-2">
        {groups.map((g) => {
          const Icon = SKILL_ICON_MAP[g.icon];
          return (
            <div key={g.id}>
              <h3 className="flex items-center gap-2.5 font-medium">
                {Icon && <Icon size={18} className="text-signal" aria-hidden="true" />}
                {g.name}
              </h3>
              <ul className="mt-3 divide-y divide-line/70 border-y border-line/70">
                {g.items.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                    <span>{s.name}</span>
                    <SignalLevel level={s.level} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Experience() {
  const { experience } = useContent();
  return (
    <Section id="experience" title="Experience" intro="Most recent first. Roles without an end date are ongoing.">
      <ol className="relative border-l border-line pl-8">
        {experience.map((e) => {
          const current = !e.endDate;
          return (
            <li key={e.id} className="relative pb-12 last:pb-0">
              <span
                aria-hidden="true"
                className={`absolute -left-[39px] top-1.5 h-3.5 w-3.5 rounded-sm border-2 ${current ? "border-signal bg-signal" : "border-line bg-abyss"}`}
              />
              <p className="text-sm text-fog">
                {formatPeriod(e.startDate, e.endDate)}
                {e.employmentType && <span className="ml-3">{e.employmentType}</span>}
              </p>
              <h3 className="type-heading mt-1 text-lg">{e.position}</h3>
              <p className="text-fog">
                {e.company}
                {e.location && <span className="ml-3 text-sm">{e.location}</span>}
              </p>
              {e.summary && <p className="mt-4 max-w-prose">{e.summary}</p>}
              {e.responsibilities.length > 0 && (
                <ul className="mt-4 max-w-prose list-disc space-y-1.5 pl-5 text-sm text-fog marker:text-line">
                  {e.responsibilities.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              )}
              {e.achievements.length > 0 && (
                <div className="mt-5 max-w-prose rounded border border-line bg-panel/60 p-4">
                  <h4 className="text-sm font-medium">Key work</h4>
                  <ul className="mt-2 space-y-1.5 text-sm">
                    {e.achievements.map((a) => (
                      <li key={a} className="flex gap-2">
                        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-signal" aria-hidden="true" />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <Tags items={e.technologies} className="mt-4" />
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

function Projects() {
  const { projects } = useContent();
  const catName = (id) => projects.categories.find((c) => c.id === id)?.name || "";
  const featured = projects.items.filter((p) => p.featured);
  const lead = featured[0] || projects.items[0];
  const rest = (featured.length > 1 ? featured.slice(1) : projects.items.filter((p) => p !== lead)).slice(0, 3);
  if (!lead) return null;
  return (
    <Section id="projects" title="Selected projects" intro={`${projects.items.length} projects across labs, client work and tooling.`}>
      <FeaturedProject project={lead} categoryName={catName(lead.category)} />
      <div className="mt-10">
        {rest.map((p) => (
          <ProjectRow key={p.id} project={p} categoryName={catName(p.category)} />
        ))}
      </div>
      <div className="mt-8 border-t border-line pt-8">
        <Link to="/projects" className="btn-ghost">
          See all {projects.items.length} projects
        </Link>
      </div>
    </Section>
  );
}

function Certifications() {
  const { certifications } = useContent();
  const [open, setOpen] = useState(null);
  const withImages = useMemo(() => certifications.filter((c) => c.image), [certifications]);
  const images = withImages.map((c) => ({ src: c.image, alt: c.name }));
  const groups = Object.entries(CERT_TYPES)
    .map(([type, label]) => ({ type, label, items: certifications.filter((c) => c.type === type) }))
    .filter((g) => g.items.length);

  return (
    <Section id="certifications" title="Certifications & training" intro="Select a certificate to view it. Credential IDs can be checked with the issuer.">
      <div className="space-y-12">
        {groups.map((g) => (
          <div key={g.type}>
            <h3 className="font-medium">{g.label}</h3>
            <ul className="mt-3">
              {g.items.map((c) => {
                const expired = isExpired(c.expiryDate);
                return (
                  <li key={c.id} className="grid grid-cols-[4.5rem_1fr] gap-4 border-t border-line py-5 sm:grid-cols-[6rem_1fr]">
                    {c.image ? (
                      <button type="button" onClick={() => setOpen(withImages.indexOf(c))} aria-label={`View certificate: ${c.name}`} className="self-start rounded border border-line">
                        <Img src={c.image} alt="" ratio="4/3" className="rounded" />
                      </button>
                    ) : (
                      <span />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium">{c.name}</p>
                      <p className="text-sm text-fog">{c.issuer}</p>
                      <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-fog">
                        {c.issueDate && (
                          <div className="flex gap-1.5">
                            <dt>Issued</dt>
                            <dd className="text-mist">{formatMonth(c.issueDate)}</dd>
                          </div>
                        )}
                        {c.expiryDate && (
                          <div className="flex gap-1.5">
                            <dt>{expired ? "Expired" : "Valid until"}</dt>
                            <dd className={expired ? "text-warn" : "text-mist"}>{formatMonth(c.expiryDate)}</dd>
                          </div>
                        )}
                        {c.credentialId && (
                          <div className="flex gap-1.5">
                            <dt>Credential ID</dt>
                            <dd className="break-all text-mist">{c.credentialId}</dd>
                          </div>
                        )}
                      </dl>
                      {c.verifyUrl && (
                        <a href={c.verifyUrl} target="_blank" rel="noopener noreferrer" className="link mt-2 inline-flex items-center gap-1 text-sm">
                          Verify with issuer <ExternalLink size={13} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </Section>
  );
}

function Education() {
  const { education } = useContent();
  return (
    <Section id="education" title="Education">
      <ul>
        {education.map((e) => (
          <li key={e.id} className="grid gap-1 border-t border-line py-6 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <p className="text-sm text-fog">
              {e.startYear ? `${e.startYear} – ` : ""}
              {e.graduationYear}
            </p>
            <div>
              <h3 className="type-heading text-lg">{e.institution}</h3>
              <p className="text-fog">{[e.degree, e.major].filter(Boolean).join(", ")}</p>
              {e.description && <p className="mt-3 max-w-prose text-sm">{e.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Contact() {
  const { profile } = useContent();
  const { contact } = profile;
  const linkedin = profile.socials.find((s) => s.platform === "linkedin");
  const github = profile.socials.find((s) => s.platform === "github");
  return (
    <Section id="contact" title="Contact" intro="The fastest way to reach me is email. I usually reply within a working day.">
      {contact.email && (
        <a href={`mailto:${contact.email}`} className="type-heading break-all text-2xl hover:text-signal sm:text-3xl">
          {contact.email}
        </a>
      )}
      <ul className="mt-10 grid gap-3 sm:grid-cols-2">
        {contact.whatsapp && (
          <li>
            <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded border border-line p-4 hover:border-fog">
              <MessageCircle size={18} className="text-signal" aria-hidden="true" /> WhatsApp
              {contact.phone && <span className="ml-auto text-sm text-fog">{contact.phone}</span>}
            </a>
          </li>
        )}
        {linkedin && (
          <li>
            <a href={linkedin.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded border border-line p-4 hover:border-fog">
              <SocialIcon platform="linkedin" size={18} className="text-signal" /> LinkedIn
            </a>
          </li>
        )}
        {github && (
          <li>
            <a href={github.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded border border-line p-4 hover:border-fog">
              <SocialIcon platform="github" size={18} className="text-signal" /> GitHub
            </a>
          </li>
        )}
      </ul>
      {contact.location && (
        <p className="mt-6 flex items-center gap-2 text-sm text-fog">
          <MapPin size={16} aria-hidden="true" /> {contact.location}
        </p>
      )}
    </Section>
  );
}

export default function Home() {
  const { settings } = useContent();
  const s = settings.sections;
  return (
    <>
      <Hero />
      <div className="divide-y divide-line/60 border-t border-line/60">
        {s.about && <About />}
        {s.skills && <Skills />}
        {s.experience && <Experience />}
        {s.projects && <Projects />}
        {s.certifications && <Certifications />}
        {s.education && <Education />}
        {s.contact && <Contact />}
      </div>
    </>
  );
}
