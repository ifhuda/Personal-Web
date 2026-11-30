// Configuration for each list-type content collection in the dashboard.
import {
  projectSchema, experienceItemSchema, certificationItemSchema, educationItemSchema, clientItemSchema,
} from "@shared/schema.js";
import { z } from "zod";
import { CERT_TYPES, SKILL_LEVELS, SKILL_ICONS } from "@shared/constants.js";
import { Badge } from "./ui.jsx";
import { AdminImg } from "./fields.jsx";
import { fmtMonth } from "./util.js";

const Title = ({ main, sub }) => (
  <div className="min-w-0">
    <p className="font-medium">{main}</p>
    {sub && <p className="truncate text-xs text-fog">{sub}</p>}
  </div>
);
const Thumb = ({ src }) =>
  src ? <AdminImg src={src} className="h-10 w-16 shrink-0 rounded border border-line object-cover" /> : <span className="h-10 w-16 shrink-0 rounded border border-dashed border-line" />;

/* ---------------- projects ---------------- */
export const projectsConfig = {
  key: "projects",
  list: "items",
  title: "Projects",
  singular: "project",
  description: "Draft projects are saved to GitHub but hidden from the public site until you publish them.",
  emptyHint: "Add a lab, a client implementation or a tool you built.",
  schema: projectSchema,
  label: (p) => p.title,
  idFrom: (p) => p.title,
  previewRoute: (p) => `/projects/${p.slug}`,
  searchText: (p) => [p.title, p.summary, p.technologies.join(" ")].join(" "),
  filters: (d) => [
    { name: "category", label: "Category", options: d.categories.map((c) => ({ value: c.id, label: c.name })) },
    { name: "status", label: "Status", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] },
  ],
  columns: [
    { label: "Project", render: (p) => <div className="flex items-center gap-3"><Thumb src={p.thumbnail} /><Title main={p.title} sub={`/projects/${p.slug}`} /></div> },
    { label: "Category", render: (p, d) => d.categories.find((c) => c.id === p.category)?.name || <Badge tone="warn">Missing</Badge> },
    { label: "Status", render: (p) => <div className="flex gap-1.5">{p.status === "draft" ? <Badge tone="warn">Draft</Badge> : <Badge tone="ok">Published</Badge>}{p.featured && <Badge tone="signal">Featured</Badge>}</div> },
    { label: "Date", render: (p) => <span className="whitespace-nowrap text-fog">{fmtMonth(p.date)}</span> },
  ],
  newItem: (d) => ({
    id: "", slug: "", title: "", category: d.categories[0]?.id || "", date: "", summary: "", description: "", technologies: [],
    thumbnail: "", gallery: [], projectUrl: "", githubUrl: "", challenges: "", solutions: "", results: "", featured: false, status: "draft", order: 0,
  }),
  fields: (d) => [
    { name: "title", label: "Title", required: true, full: true },
    { name: "slug", label: "Page address", help: "Used in the URL: /projects/your-address. Leave empty to create it from the title. Changing it breaks links already shared.", placeholder: "generated from the title" },
    { name: "category", label: "Category", type: "select", required: true, options: d.categories.map((c) => ({ value: c.id, label: c.name })), placeholder: "Choose a category" },
    { name: "date", label: "Date", type: "month" },
    { name: "status", label: "Visibility", type: "select", options: [{ value: "published", label: "Published (visible on the site)" }, { value: "draft", label: "Draft (hidden)" }] },
    { name: "featured", label: "Featured", type: "checkbox", checkboxLabel: "Show on the home page" },
    { name: "summary", label: "Short description", type: "textarea", rows: 2, required: true, full: true, help: "One or two sentences. Shown in lists and in link previews." },
    { name: "description", label: "Project details", type: "textarea", rows: 7, full: true, help: "Blank line = new paragraph. Lines starting with “- ” become a bullet list." },
    { name: "technologies", label: "Technologies", type: "tags", full: true, placeholder: "FortiGate, SD-WAN, BGP" },
    { type: "heading", label: "Case study (optional)" },
    { name: "challenges", label: "Challenge", type: "textarea", rows: 3, full: true },
    { name: "solutions", label: "Solution", type: "textarea", rows: 3, full: true },
    { name: "results", label: "Result", type: "textarea", rows: 3, full: true },
    { type: "heading", label: "Images and links" },
    { name: "thumbnail", label: "Thumbnail", type: "image", kind: "projects", full: true },
    { name: "gallery", label: "Gallery", type: "gallery", kind: "projects", full: true },
    { name: "projectUrl", label: "Project link", type: "url", placeholder: "https://" },
    { name: "githubUrl", label: "GitHub link", type: "url", placeholder: "https://github.com/…" },
  ],
};

/* ---------------- experience ---------------- */
export const experienceConfig = {
  key: "experience",
  list: "items",
  title: "Experience",
  singular: "role",
  description: "Shown as a timeline, in the order below. Leave the end date empty for a current role.",
  schema: experienceItemSchema,
  label: (e) => [e.position, e.company].filter(Boolean).join(", "),
  idFrom: (e) => `${e.company} ${e.position}`,
  previewRoute: () => "/#experience",
  searchText: (e) => [e.company, e.position, e.location, e.technologies.join(" ")].join(" "),
  columns: [
    { label: "Role", render: (e) => <Title main={e.position} sub={e.company || "Company hidden"} /> },
    { label: "Period", render: (e) => <span className="whitespace-nowrap text-fog">{fmtMonth(e.startDate)} – {e.endDate ? fmtMonth(e.endDate) : <Badge tone="ok">Present</Badge>}</span> },
    { label: "Type", render: (e) => <span className="text-fog">{e.employmentType}</span> },
  ],
  newItem: () => ({ id: "", company: "", position: "", location: "", employmentType: "Full-time", startDate: "", endDate: "", summary: "", responsibilities: [], achievements: [], technologies: [], order: 0 }),
  fields: () => [
    { name: "position", label: "Position", required: true },
    { name: "company", label: "Company", help: "Optional. Leave empty to keep your employer private." },
    { name: "startDate", label: "Start", type: "month", required: true },
    { name: "endDate", label: "End", type: "month", help: "Leave empty if you still work here." },
    { name: "employmentType", label: "Employment type", placeholder: "Full-time, Contract, Freelance…" },
    { name: "location", label: "Location" },
    { name: "summary", label: "Summary", type: "textarea", rows: 3, full: true },
    { name: "responsibilities", label: "Responsibilities", type: "lines", rows: 6, full: true, help: "One per line." },
    { name: "achievements", label: "Key achievements", type: "lines", rows: 4, full: true, help: "One per line. Highlighted on the site — use outcomes and client names you are allowed to mention." },
    { name: "technologies", label: "Technical environment", type: "tags", full: true },
  ],
};

/* ---------------- client work ---------------- */
export const clientsConfig = {
  key: "clients",
  list: "items",
  title: "Client work",
  singular: "client project",
  description: "Client implementations shown on the home page and the resume. For confidentiality, describe the client by industry and segment instead of naming the company.",
  schema: clientItemSchema,
  label: (c) => c.client,
  idFrom: (c) => `${c.client} ${c.type}`,
  // ids are built from industry + work type, never from a company name
  previewRoute: () => "/#clients",
  searchText: (c) => [c.client, c.work, c.type, c.technologies.join(" ")].join(" "),
  columns: [
    { label: "Client", render: (c) => <Title main={[c.client, c.segment].filter(Boolean).join(" · ")} sub={c.work} /> },
    { label: "Type", render: (c) => <span className="whitespace-nowrap text-fog">{c.type}</span> },
  ],
  newItem: () => ({ id: "", client: "", segment: "", work: "", type: "", technologies: [], order: 0 }),
  fields: () => [
    { name: "client", label: "Industry", required: true, placeholder: "Energy, Healthcare, Government…", help: "Shown instead of the company name." },
    { name: "segment", label: "Segment", placeholder: "State-owned enterprise, Ministry, Private group…" },
    { name: "work", label: "What you did", type: "textarea", rows: 3, required: true, full: true, help: "One sentence: the work and its purpose." },
    { name: "type", label: "Type of work", placeholder: "Firewall migration, SD-WAN, WAF…" },
    { name: "technologies", label: "Technologies", type: "tags" },
  ],
};

/* ---------------- certifications ---------------- */
export const certificationsConfig = {
  key: "certifications",
  list: "items",
  title: "Certifications",
  singular: "certification",
  description: "Certifications, training and achievements. Expired items are labelled automatically.",
  schema: certificationItemSchema,
  label: (c) => c.name,
  idFrom: (c) => `${c.issuer} ${c.name}`,
  previewRoute: () => "/#certifications",
  searchText: (c) => [c.name, c.issuer, c.credentialId].join(" "),
  filters: () => [{ name: "type", label: "Type", options: Object.entries(CERT_TYPES).map(([value, label]) => ({ value, label })) }],
  columns: [
    { label: "Name", render: (c) => <div className="flex items-center gap-3"><Thumb src={c.image?.endsWith(".pdf") ? "" : c.image} /><Title main={c.name} sub={c.issuer} /></div> },
    { label: "Type", render: (c) => <div className="flex gap-1.5">{CERT_TYPES[c.type]}{c.featured && <Badge tone="signal">Highlighted</Badge>}</div> },
    { label: "Issued", render: (c) => <span className="whitespace-nowrap text-fog">{fmtMonth(c.issueDate)}</span> },
    { label: "Expires", render: (c) => <span className="whitespace-nowrap text-fog">{fmtMonth(c.expiryDate) || "—"}</span> },
  ],
  newItem: () => ({ id: "", name: "", issuer: "", type: "certification", issueDate: "", expiryDate: "", credentialId: "", image: "", verifyUrl: "", description: "", featured: false, order: 0 }),
  fields: () => [
    { name: "name", label: "Certification name", required: true, full: true },
    { name: "issuer", label: "Issuer", required: true },
    { name: "type", label: "Type", type: "select", options: Object.entries(CERT_TYPES).map(([value, label]) => ({ value, label })) },
    { name: "issueDate", label: "Issue date", type: "month" },
    { name: "expiryDate", label: "Expiry date", type: "month", help: "Leave empty if it does not expire." },
    { name: "credentialId", label: "Credential ID" },
    { name: "featured", label: "Highlight", type: "checkbox", checkboxLabel: "Show as a large card with the certificate image" },
    { name: "verifyUrl", label: "Verification link", type: "url", placeholder: "https://" },
    { name: "image", label: "Certificate", type: "image", kind: "certificates", pdf: true, full: true },
    { name: "description", label: "Description", type: "textarea", rows: 3, full: true },
  ],
};

/* ---------------- education ---------------- */
export const educationConfig = {
  key: "education",
  list: "items",
  title: "Education",
  singular: "education record",
  schema: educationItemSchema,
  label: (e) => e.institution,
  idFrom: (e) => e.institution,
  previewRoute: () => "/#education",
  searchText: (e) => [e.institution, e.degree, e.major].join(" "),
  columns: [
    { label: "Institution", render: (e) => <Title main={e.institution} sub={[e.degree, e.major].filter(Boolean).join(", ")} /> },
    { label: "Years", render: (e) => <span className="text-fog">{[e.startYear, e.graduationYear].filter(Boolean).join(" – ")}</span> },
  ],
  newItem: () => ({ id: "", institution: "", degree: "", major: "", startYear: "", graduationYear: "", location: "", description: "", order: 0 }),
  fields: () => [
    { name: "institution", label: "Institution", required: true, full: true },
    { name: "degree", label: "Degree", placeholder: "Bachelor's degree" },
    { name: "major", label: "Major" },
    { name: "startYear", label: "Start year", placeholder: "2019" },
    { name: "graduationYear", label: "Graduation year", placeholder: "2023" },
    { name: "location", label: "Location" },
    { name: "description", label: "Description", type: "textarea", rows: 3, full: true },
  ],
};

/* ---------------- skills ---------------- */
const skillItemSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Skill name is required").max(80),
  category: z.string().min(1, "Choose a category"),
  level: z.number().int().min(1).max(4),
  order: z.number(),
});
const levelOptions = Object.entries(SKILL_LEVELS).map(([v, l]) => ({ value: Number(v), label: `${v} — ${l}` }));

export const skillsConfig = {
  key: "skills",
  list: "items",
  title: "Skills",
  singular: "skill",
  description: "Grouped by category on the site. Level is shown as signal bars, not percentages.",
  schema: skillItemSchema,
  label: (s) => s.name,
  idFrom: (s) => `${s.category} ${s.name}`,
  previewRoute: () => "/#skills",
  searchText: (s) => s.name,
  filters: (d) => [{ name: "category", label: "Category", options: d.categories.map((c) => ({ value: c.id, label: c.name })) }],
  columns: [
    { label: "Skill", render: (s) => <span className="font-medium">{s.name}</span> },
    { label: "Category", render: (s, d) => d.categories.find((c) => c.id === s.category)?.name || <Badge tone="warn">Missing</Badge> },
    { label: "Level", render: (s) => <span className="text-fog">{SKILL_LEVELS[s.level]}</span> },
  ],
  newItem: (d) => ({ id: "", name: "", category: d.categories[0]?.id || "", level: 3, order: 0 }),
  fields: (d) => [
    { name: "name", label: "Skill name", required: true, full: true },
    { name: "category", label: "Category", type: "select", options: d.categories.map((c) => ({ value: c.id, label: c.name })) },
    { name: "level", label: "Level", type: "select", number: true, options: levelOptions },
  ],
};

export const SKILL_ICON_OPTIONS = SKILL_ICONS.map((i) => ({ value: i, label: i }));
