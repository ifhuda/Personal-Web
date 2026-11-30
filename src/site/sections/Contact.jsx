import { MapPin, MessageCircle } from "lucide-react";
import { useContent } from "../content.js";
import { Section, SocialIcon } from "../components/ui.jsx";

export default function Contact() {
  const { profile } = useContent();
  const { contact } = profile;
  const links = [
    contact.whatsapp && { href: `https://wa.me/${contact.whatsapp}`, label: "WhatsApp", icon: <MessageCircle size={17} aria-hidden="true" />, note: contact.phone },
    ...profile.socials
      .filter((s) => ["linkedin", "github"].includes(s.platform))
      .map((s) => ({ href: s.url, label: s.label, icon: <SocialIcon platform={s.platform} size={17} /> })),
  ].filter(Boolean);

  return (
    <Section id="contact" title="Contact" intro="Email is the fastest way to reach me.">
      {contact.email && (
        <a href={`mailto:${contact.email}`} className="type-heading break-all text-2xl hover:text-signal sm:text-3xl">
          {contact.email}
        </a>
      )}
      <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-fog hover:text-mist">
              <span className="text-signal">{l.icon}</span>
              {l.label}
              {l.note && <span>{l.note}</span>}
            </a>
          </li>
        ))}
        {contact.location && (
          <li className="inline-flex items-center gap-2 text-fog">
            <MapPin size={17} className="text-signal" aria-hidden="true" />
            {contact.location}
          </li>
        )}
      </ul>
    </Section>
  );
}
