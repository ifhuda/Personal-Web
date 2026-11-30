import {
  Activity, Cloud, Cpu, Database, Globe, Lock, Network, Server, Settings, Shield, Terminal, Wifi, Code2, Award, Link as LinkIcon,
} from "lucide-react";
import { Linkedin, Github, Instagram, Youtube, Facebook, X as XLogo } from "./BrandIcons.jsx";
import { SKILL_LEVELS } from "@shared/constants.js";

export const SKILL_ICON_MAP = {
  network: Network, shield: Shield, lock: Lock, server: Server, cloud: Cloud, terminal: Terminal,
  settings: Settings, activity: Activity, code: Code2, database: Database, wifi: Wifi, cpu: Cpu,
};

const SOCIAL_ICON_MAP = {
  linkedin: Linkedin, github: Github, instagram: Instagram, youtube: Youtube, facebook: Facebook,
  x: XLogo, website: Globe, credly: Award, other: LinkIcon,
};

export function SocialIcon({ platform, ...props }) {
  const Icon = SOCIAL_ICON_MAP[platform] || LinkIcon;
  return <Icon aria-hidden="true" {...props} />;
}

/** Section with a heading rail on the left (desktop) and content on the right. */
export function Section({ id, title, intro, children, className = "" }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`page py-16 sm:py-20 ${className}`}>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        <header className="lg:col-span-3">
          <div className="lg:sticky lg:top-24">
            <h2 id={`${id}-title`} className="type-heading text-xl sm:text-2xl">
              {title}
            </h2>
            {intro && <p className="mt-3 max-w-sm text-sm text-fog">{intro}</p>}
          </div>
        </header>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </section>
  );
}

/** Proficiency shown as signal bars — the networking vernacular for "how strong". */
export function SignalLevel({ level }) {
  const label = SKILL_LEVELS[level] || "";
  return (
    <span className="inline-flex items-end gap-[3px]" role="img" aria-label={label} title={label}>
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`w-[4px] rounded-xs ${n <= level ? "bg-signal" : "bg-line"}`}
          style={{ height: `${4 + n * 3}px` }}
        />
      ))}
    </span>
  );
}

export function Tags({ items, className = "" }) {
  if (!items?.length) return null;
  return (
    <ul className={`flex flex-wrap gap-1.5 ${className}`} aria-label="Technologies">
      {items.map((t) => (
        <li key={t} className="tag">
          {t}
        </li>
      ))}
    </ul>
  );
}

/**
 * Plain-text content → paragraphs and bullet lists. Never uses innerHTML,
 * so content from the CMS cannot inject markup.
 */
export function RichText({ text, className = "" }) {
  if (!text) return null;
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className={`space-y-4 ${className}`}>
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => /^[-*•]\s+/.test(l))) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-fog">
              {lines.map((l, j) => (
                <li key={j}>{l.replace(/^[-*•]\s+/, "")}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

/** Lazy image with a fixed aspect box so the layout never jumps while loading. */
export function Img({ src, alt, ratio = "16/9", className = "", imgClassName = "", eager = false }) {
  return (
    <div className={`overflow-hidden bg-panel ${className}`} style={{ aspectRatio: ratio }}>
      {src ? (
        <img
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className={`h-full w-full object-cover ${imgClassName}`}
        />
      ) : null}
    </div>
  );
}
