// Single source of truth for content shape.
// Used by: the API (server-side validation before any GitHub write),
// the admin dashboard (form validation) and the build (scripts/validate-content.mjs).
import { z } from "zod";
import { SKILL_ICONS, CERT_TYPES, ACCENTS, SOCIAL_PLATFORMS } from "./constants.js";

export * from "./constants.js";

const MAX_TEXT = 6000;

const text = (max = 200) => z.string().trim().max(max);
const required = (max = 200, label = "This field") =>
  z.string().trim().min(1, `${label} is required`).max(max);

export const ID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const id = z.string().regex(ID_RE, "Use lowercase letters, numbers and dashes");

// Only http(s) links are allowed. Blocks javascript:, data: and other schemes (XSS).
const url = z
  .string()
  .trim()
  .max(500)
  .refine((v) => {
    if (v === "") return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Enter a full link starting with https://");


// Paths to files we host. Uploads live under /uploads/<kind>/; a few site defaults live at the root.
export const ASSET_RE =
  /^\/uploads\/(projects|certificates|profile|cv|docs|site)\/[a-z0-9][a-z0-9._-]{0,120}\.(webp|png|jpe?g|pdf|ico)$/;
const ROOT_ASSET_RE = /^\/[a-z0-9][a-z0-9._-]{0,60}\.(png|svg|ico|webp)$/;

const asset = z
  .string()
  .trim()
  .refine((v) => v === "" || ASSET_RE.test(v), "Upload a file instead of typing a path");
const siteAsset = z
  .string()
  .trim()
  .refine((v) => v === "" || ASSET_RE.test(v) || ROOT_ASSET_RE.test(v), "Invalid file path");

const month = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-(0[1-9]|1[0-2])$/.test(v), "Use the format YYYY-MM");
const year = z
  .string()
  .trim()
  .refine((v) => v === "" || /^(19|20)\d{2}$/.test(v), "Use a four-digit year");
const order = z.number().int().min(0).max(10000);
const list = (item, max = 30) => z.array(item).max(max);

function uniqueBy(arr, key, ctx, label, path) {
  const seen = new Set();
  arr.forEach((item, i) => {
    if (seen.has(item[key])) {
      ctx.addIssue({ code: "custom", message: `Duplicate ${label} "${item[key]}"`, path: [...path, i, key] });
    }
    seen.add(item[key]);
  });
}

/* ---------- profile ---------- */

export const profileSchema = z.object({
  name: required(80, "Name"),
  title: required(100, "Professional title"),
  headline: required(240, "Headline"),
  intro: text(600),
  about: text(MAX_TEXT),
  location: text(100),
  photo: asset,
  availability: z.object({
    status: z.enum(["open", "limited", "unavailable"]),
    label: text(120),
  }),
  focus: list(text(80), 12),
  strengths: list(text(60), 12),
  contact: z.object({
    email: z.union([z.literal(""), z.email("Enter a valid email address").max(120)]),
    phone: text(40),
    whatsapp: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{8,15}$/.test(v), "Digits only, with country code (e.g. 6281234567890)"),
    location: text(100),
  }),
  socials: list(
    z.object({ platform: z.enum(SOCIAL_PLATFORMS), label: required(40, "Label"), url: url.refine((v) => v !== "", "Link is required") }),
    12
  ),
});

/* ---------- projects ---------- */
export const projectSchema = z.object({
  id,
  slug: id,
  title: required(140, "Title"),
  category: required(80, "Category"),
  date: month,
  summary: required(300, "Short description"),
  description: text(MAX_TEXT),
  technologies: list(text(50), 30),
  thumbnail: asset,
  gallery: list(asset.refine((v) => v !== ""), 20),
  projectUrl: url,
  githubUrl: url,
  challenges: text(MAX_TEXT),
  solutions: text(MAX_TEXT),
  results: text(MAX_TEXT),
  featured: z.boolean(),
  status: z.enum(["published", "draft"]),
  order,
});

export const projectsSchema = z
  .object({
    categories: list(z.object({ id, name: required(60, "Category name") }), 40),
    items: list(projectSchema, 300),
  })
  .superRefine((v, ctx) => {
    uniqueBy(v.categories, "id", ctx, "category", ["categories"]);
    uniqueBy(v.items, "id", ctx, "project id", ["items"]);
    uniqueBy(v.items, "slug", ctx, "slug", ["items"]);
    const cats = new Set(v.categories.map((c) => c.id));
    v.items.forEach((p, i) => {
      if (!cats.has(p.category)) {
        ctx.addIssue({ code: "custom", message: `Unknown category "${p.category}"`, path: ["items", i, "category"] });
      }
    });
  });

/* ---------- experience ---------- */
export const experienceItemSchema = z.object({
  id,
  company: text(120), // optional: leave empty to keep the employer private
  position: required(120, "Position"),
  location: text(100),
  employmentType: text(40),
  startDate: month.refine((v) => v !== "", "Start date is required"),
  endDate: month, // empty = current role
  summary: text(1000),
  responsibilities: list(text(400), 20),
  achievements: list(text(400), 20),
  technologies: list(text(50), 30),
  order,
});
export const experienceSchema = z
  .object({ items: list(experienceItemSchema, 60) })
  .superRefine((v, ctx) => {
    uniqueBy(v.items, "id", ctx, "id", ["items"]);
    v.items.forEach((e, i) => {
      if (e.endDate && e.endDate < e.startDate) {
        ctx.addIssue({ code: "custom", message: "End date is before start date", path: ["items", i, "endDate"] });
      }
    });
  });

/* ---------- skills ---------- */

export const skillsSchema = z
  .object({
    categories: list(
      z.object({ id, name: required(60, "Category name"), icon: z.enum(SKILL_ICONS), order }),
      30
    ),
    items: list(
      z.object({ id, name: required(80, "Skill name"), category: required(80, "Category"), level: z.number().int().min(1).max(4), order }),
      400
    ),
  })
  .superRefine((v, ctx) => {
    uniqueBy(v.categories, "id", ctx, "category", ["categories"]);
    uniqueBy(v.items, "id", ctx, "skill id", ["items"]);
    const cats = new Set(v.categories.map((c) => c.id));
    v.items.forEach((s, i) => {
      if (!cats.has(s.category)) {
        ctx.addIssue({ code: "custom", message: `Unknown category "${s.category}"`, path: ["items", i, "category"] });
      }
    });
  });

/* ---------- certifications ---------- */

export const certificationItemSchema = z.object({
  id,
  name: required(160, "Certification name"),
  issuer: required(120, "Issuer"),
  type: z.enum(Object.keys(CERT_TYPES)),
  issueDate: month,
  expiryDate: month,
  credentialId: text(120),
  image: asset,
  verifyUrl: url,
  description: text(1500),
  featured: z.boolean().default(false),
  order,
});
export const certificationsSchema = z
  .object({ items: list(certificationItemSchema, 200) })
  .superRefine((v, ctx) => uniqueBy(v.items, "id", ctx, "id", ["items"]));

/* ---------- client work ---------- */
export const clientItemSchema = z.object({
  id,
  client: required(140, "Client"), // shown publicly: use an industry, not a company name, unless allowed
  segment: text(80),
  work: required(400, "What you did"),
  type: text(60),
  technologies: list(text(50), 20),
  order,
});
export const clientsSchema = z
  .object({ items: list(clientItemSchema, 200) })
  .superRefine((v, ctx) => uniqueBy(v.items, "id", ctx, "id", ["items"]));

/* ---------- education ---------- */
export const educationItemSchema = z.object({
  id,
  institution: required(160, "Institution"),
  degree: text(120),
  major: text(120),
  startYear: year,
  graduationYear: year,
  location: text(100),
  description: text(1500),
  order,
});
export const educationSchema = z
  .object({ items: list(educationItemSchema, 30) })
  .superRefine((v, ctx) => uniqueBy(v.items, "id", ctx, "id", ["items"]));

/* ---------- settings ---------- */

export const settingsSchema = z
  .object({
    siteTitle: required(120, "Website title"),
    siteDescription: required(300, "SEO description"),
    siteUrl: url.refine((v) => v.startsWith("https://"), "Use the https:// address of the site"),
    keywords: list(text(60), 20),
    ogImage: siteAsset,
    favicon: siteAsset,
    theme: z.object({ default: z.enum(["dark", "light", "system"]), accent: z.enum(Object.keys(ACCENTS)) }),
    sections: z.object({
      about: z.boolean(),
      skills: z.boolean(),
      experience: z.boolean(),
      clients: z.boolean().default(true),
      projects: z.boolean(),
      certifications: z.boolean(),
      education: z.boolean(),
      contact: z.boolean(),
    }),
    footer: z.object({ text: text(200), showLastUpdated: z.boolean() }),
    cv: z.object({
      active: z.string().max(80),
      files: list(
        z.object({
          id,
          label: required(80, "Label"),
          path: asset.refine((v) => v.startsWith("/uploads/cv/") && v.endsWith(".pdf"), "CV must be an uploaded PDF"),
          uploadedAt: z.string().max(40),
        }),
        20
      ),
    }),
  })
  .superRefine((v, ctx) => {
    uniqueBy(v.cv.files, "id", ctx, "CV", ["cv", "files"]);
    if (v.cv.active && !v.cv.files.some((f) => f.id === v.cv.active)) {
      ctx.addIssue({ code: "custom", message: "Active CV is not in the list", path: ["cv", "active"] });
    }
  });

/* ---------- registry ---------- */
// The ONLY content files the API may read or write.
export const CONTENT_FILES = {
  profile: { path: "data/profile.json", schema: profileSchema, label: "Profile" },
  projects: { path: "data/projects.json", schema: projectsSchema, label: "Projects" },
  experience: { path: "data/experience.json", schema: experienceSchema, label: "Experience" },
  clients: { path: "data/clients.json", schema: clientsSchema, label: "Client work" },
  skills: { path: "data/skills.json", schema: skillsSchema, label: "Skills" },
  certifications: { path: "data/certifications.json", schema: certificationsSchema, label: "Certifications" },
  education: { path: "data/education.json", schema: educationSchema, label: "Education" },
  settings: { path: "data/settings.json", schema: settingsSchema, label: "Settings" },
};
export const CONTENT_KEYS = Object.keys(CONTENT_FILES);

// Upload rules. Sizes are raw bytes; Vercel caps request bodies at 4.5 MB and base64 adds ~33%.
export const UPLOAD_RULES = {
  image: { exts: ["webp", "png", "jpg", "jpeg"], maxBytes: 3 * 1024 * 1024 },
  pdf: { exts: ["pdf"], maxBytes: 3 * 1024 * 1024 },
  icon: { exts: ["png", "ico"], maxBytes: 256 * 1024 },
};
export const KIND_RULES = {
  projects: ["image"],
  certificates: ["image", "pdf"],
  profile: ["image"],
  cv: ["pdf"],
  docs: ["pdf"],
  site: ["image", "icon"],
};

export function formatIssues(error) {
  return error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
}
