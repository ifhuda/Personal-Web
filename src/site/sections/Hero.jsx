import { Link } from "react-router";
import { BadgeCheck, Download } from "lucide-react";
import { useContent } from "../content.js";
import { SocialIcon } from "../components/ui.jsx";
import Topology from "../components/Topology.jsx";

const AVAILABILITY_DOT = { open: "bg-ok", limited: "bg-signal", unavailable: "bg-fog" };

export default function Hero() {
  const { profile, projects, certifications, cvUrl } = useContent();
  const lead = certifications.find((c) => c.featured);
  const lab = projects.items.find((p) => p.slug.includes("advpn"));

  return (
    <section className="page grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="flex items-center gap-4">
          {profile.photo && (
            <img src={profile.photo} alt={`Portrait of ${profile.name}`} width="64" height="64" className="h-16 w-16 rounded-full object-cover" />
          )}
          {profile.availability.label && (
            <p className="flex items-center gap-2 text-sm text-fog">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${AVAILABILITY_DOT[profile.availability.status]}`} aria-hidden="true" />
              {profile.availability.label}
            </p>
          )}
        </div>

        <h1 className="type-display mt-8 text-[clamp(2.6rem,7vw,5rem)]">{profile.name}</h1>
        <p className="type-heading mt-4 text-xl text-signal sm:text-2xl">{profile.title}</p>
        <p className="mt-6 max-w-prose text-lg">{profile.headline}</p>

        {lead && (
          <a href="#certifications" className="mt-5 inline-flex items-center gap-2 text-sm text-fog hover:text-mist">
            <BadgeCheck size={16} className="text-signal" aria-hidden="true" />
            {lead.name}
          </a>
        )}

        <div className="mt-9 flex flex-wrap items-center gap-3">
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
          <ul className="ml-1 flex gap-1">
            {profile.socials.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-10 w-10 place-items-center rounded text-fog hover:text-mist">
                  <SocialIcon platform={s.platform} size={18} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="lg:col-span-5">
        <Topology projectSlug={lab?.slug} />
      </div>
    </section>
  );
}
