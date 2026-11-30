import { Plus, Trash2 } from "lucide-react";
import { profileSchema, settingsSchema } from "@shared/schema.js";
import { ACCENTS, SOCIAL_PLATFORMS } from "@shared/constants.js";
import ObjectForm from "./ObjectForm.jsx";

const PROFILE_FIELDS = [
  { name: "name", label: "Full name", required: true },
  { name: "title", label: "Professional title", required: true },
  { name: "photo", label: "Profile photo", type: "image", kind: "profile", full: true, help: "A square, well-lit headshot works best." },
  { name: "headline", label: "Headline", type: "textarea", rows: 2, required: true, full: true, help: "The first sentence visitors read, under your title." },
  { name: "intro", label: "Professional introduction", type: "textarea", rows: 3, full: true, help: "Also used as the summary on the resume page." },
  { name: "about", label: "About me", type: "textarea", rows: 9, full: true, help: "Blank line = new paragraph." },
  { name: "location", label: "Location", placeholder: "Jakarta, Indonesia" },
  {
    name: "availability.status",
    label: "Availability",
    type: "select",
    options: [
      { value: "open", label: "Open to opportunities (green)" },
      { value: "limited", label: "Limited availability (amber)" },
      { value: "unavailable", label: "Not available (grey)" },
    ],
  },
  { name: "availability.label", label: "Availability text", full: true, help: "Shown next to your photo. Leave empty to hide." },
  { name: "focus", label: "Focus areas", type: "lines", rows: 4, help: "One per line." },
  { name: "strengths", label: "Working style", type: "lines", rows: 4, help: "One per line." },
  { type: "heading", label: "Contact information" },
  { name: "contact.email", label: "Email", type: "email" },
  { name: "contact.phone", label: "Phone (display)", placeholder: "+62 812 3456 7890" },
  { name: "contact.whatsapp", label: "WhatsApp number", help: "Digits only with country code, e.g. 6281234567890. Leave empty to hide the WhatsApp button." },
  { name: "contact.location", label: "Contact location" },
  { type: "heading", label: "Social media" },
  {
    name: "socials",
    label: "Links",
    type: "custom",
    full: true,
    help: "Shown in the hero, contact section and footer, in this order.",
    render: (value, set) => <SocialsEditor value={value || []} onChange={set} />,
  },
];

function SocialsEditor({ value, onChange }) {
  const set = (i, patch) => onChange(value.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div>
      <ul className="space-y-2">
        {value.map((s, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <select aria-label="Platform" value={s.platform} onChange={(e) => set(i, { platform: e.target.value })} className="rounded border border-line bg-abyss px-2 py-2 text-sm">
              {SOCIAL_PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <input aria-label="Label" value={s.label} onChange={(e) => set(i, { label: e.target.value })} placeholder="Label" className="w-32 rounded border border-line bg-abyss px-3 py-2 text-sm" />
            <input aria-label="Link" value={s.url} onChange={(e) => set(i, { url: e.target.value })} placeholder="https://" className="min-w-[14rem] flex-1 rounded border border-line bg-abyss px-3 py-2 text-sm" />
            <button type="button" aria-label={`Remove ${s.label}`} onClick={() => onChange(value.filter((_, j) => j !== i))} className="p-2 text-fog hover:text-red-400">
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => onChange([...value, { platform: "website", label: "", url: "" }])} className="mt-3 inline-flex items-center gap-1.5 text-sm text-signal">
        <Plus size={15} aria-hidden="true" /> Add link
      </button>
    </div>
  );
}

export function ProfilePage() {
  return (
    <ObjectForm
      fileKey="profile"
      title="Profile"
      description="Your name, introduction, photo, availability, contact details and social links."
      schema={profileSchema}
      fields={PROFILE_FIELDS}
    />
  );
}

const SETTINGS_FIELDS = [
  { name: "siteTitle", label: "Website title", required: true, full: true, help: "Browser tab and search results title for the home page." },
  { name: "siteDescription", label: "SEO description", type: "textarea", rows: 3, required: true, full: true, help: "About 150 characters. Shown under the title in search results and link previews." },
  { name: "keywords", label: "Keywords", type: "tags", full: true },
  { name: "siteUrl", label: "Website address", required: true, help: "Used for canonical links, the sitemap and share previews." },
  { name: "favicon", label: "Favicon", type: "image", kind: "site", help: "Square PNG (at least 64×64) or ICO." },
  { name: "ogImage", label: "Share image", type: "image", kind: "site", full: true, help: "1200×630 image shown when the site is shared on LinkedIn, WhatsApp, etc." },
  { type: "heading", label: "Theme" },
  {
    name: "theme.default",
    label: "Default theme",
    type: "select",
    options: [
      { value: "dark", label: "Dark" },
      { value: "light", label: "Light" },
      { value: "system", label: "Follow visitor's device" },
    ],
  },
  { name: "theme.accent", label: "Accent colour", type: "select", options: Object.keys(ACCENTS).map((a) => ({ value: a, label: a[0].toUpperCase() + a.slice(1) })) },
  { type: "heading", label: "Home page sections" },
  ...[
    ["about", "About"],
    ["experience", "Experience"],
    ["clients", "Client work"],
    ["projects", "Projects"],
    ["certifications", "Certifications"],
    ["skills", "Skills"],
    ["education", "Education"],
    ["contact", "Contact"],
  ].map(([s, label]) => ({
    name: `sections.${s}`,
    label,
    type: "checkbox",
    checkboxLabel: "Show this section",
  })),
  { type: "heading", label: "Footer" },
  { name: "footer.text", label: "Footer text", full: true },
  { name: "footer.showLastUpdated", label: "Last updated", type: "checkbox", checkboxLabel: "Show the date of the last update" },
];

export function SettingsPage() {
  return (
    <ObjectForm
      fileKey="settings"
      title="Website settings"
      description="Title, SEO, share image, theme and which sections appear. Social links and contact details live in Profile."
      schema={settingsSchema}
      fields={SETTINGS_FIELDS}
    />
  );
}

