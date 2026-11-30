// Turns raw CMS data into what the public site renders: drafts removed, everything sorted,
// the active CV resolved. Pure function — used by the build and by the admin live preview.
const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

export function toPublicContent(raw, { buildTime = new Date().toISOString(), includeDrafts = false } = {}) {
  const { profile, projects, experience, clients, skills, certifications, education, settings } = raw;
  const activeCv = settings.cv.files.find((f) => f.id === settings.cv.active) || null;
  const items = projects.items.filter((p) => includeDrafts || p.status === "published").sort(byOrder);
  const usedCats = new Set(items.map((p) => p.category));
  return {
    profile,
    projects: {
      categories: projects.categories.filter((c) => usedCats.has(c.id)),
      items,
    },
    experience: [...experience.items].sort(byOrder),
    clients: [...(clients?.items || [])].sort(byOrder),
    skills: {
      categories: [...skills.categories].sort(byOrder),
      items: [...skills.items].sort(byOrder),
    },
    certifications: [...certifications.items].sort(byOrder),
    education: [...education.items].sort(byOrder),
    settings: { ...settings, cv: undefined },
    cvUrl: activeCv ? activeCv.path : "",
    buildTime,
  };
}

