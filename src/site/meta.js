// Per-route SEO metadata. Used by the prerenderer (full <head>) and on the client (document.title).
export function getMeta(pathname, content) {
  const { profile, settings, projects, certifications } = content;
  const base = settings.siteUrl.replace(/\/$/, "");
  const path = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const abs = (p) => (p && p.startsWith("/") ? base + p : p);

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.name,
    jobTitle: profile.title,
    description: profile.intro,
    url: base + "/",
    image: abs(profile.photo) || undefined,
    email: profile.contact.email ? `mailto:${profile.contact.email}` : undefined,
    address: profile.location ? { "@type": "PostalAddress", addressLocality: profile.location } : undefined,
    sameAs: profile.socials.map((s) => s.url),
    knowsAbout: profile.focus,
    hasCredential: certifications
      .filter((c) => c.featured)
      .map((c) => ({
        "@type": "EducationalOccupationalCredential",
        name: c.name,
        credentialCategory: "certification",
        recognizedBy: { "@type": "Organization", name: c.issuer },
        validUntil: c.expiryDate || undefined,
      })),
  };

  const meta = {
    title: settings.siteTitle,
    description: settings.siteDescription,
    canonical: base + path,
    image: abs(settings.ogImage),
    type: "website",
    jsonLd: [person],
    status: 200,
  };

  if (path === "/projects") {
    meta.title = `Projects | ${profile.name}`;
    meta.description = `Network, security and automation projects by ${profile.name}: SD-WAN, FortiGate, IPsec and Python tooling.`;
  } else if (path.startsWith("/projects/")) {
    const p = projects.items.find((x) => `/projects/${x.slug}` === path);
    if (p) {
      meta.title = `${p.title} | ${profile.name}`;
      meta.description = p.summary;
      meta.image = abs(p.thumbnail) || meta.image;
      meta.type = "article";
      meta.jsonLd = [
        person,
        {
          "@context": "https://schema.org",
          "@type": "CreativeWork",
          name: p.title,
          description: p.summary,
          image: abs(p.thumbnail) || undefined,
          dateCreated: p.date || undefined,
          keywords: p.technologies.join(", "),
          author: { "@type": "Person", name: profile.name },
          url: base + path,
        },
      ];
    } else Object.assign(meta, notFound(profile));
  } else if (path === "/resume") {
    meta.title = `Resume | ${profile.name}`;
    meta.description = `Resume of ${profile.name}, ${profile.title}. Experience, education, skills and certifications.`;
  } else if (path === "/privacy") {
    meta.title = `Privacy | ${profile.name}`;
    meta.description = `Privacy policy of ${profile.name}'s portfolio: a static site with no tracking, no analytics and no visitor accounts.`;
  } else if (path !== "/") {
    Object.assign(meta, notFound(profile));
  }
  return meta;
}

function notFound(profile) {
  return { title: `Page not found | ${profile.name}`, status: 404, canonical: null };
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function renderHead(meta, settings) {
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    settings.keywords?.length ? `<meta name="keywords" content="${esc(settings.keywords.join(", "))}" />` : "",
    meta.canonical ? `<link rel="canonical" href="${esc(meta.canonical)}" />` : `<meta name="robots" content="noindex" />`,
    `<link rel="icon" href="${esc(settings.favicon || "/favicon.svg")}" />`,
    `<meta name="theme-color" content="#070D1A" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="${esc(settings.siteTitle)}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    meta.canonical ? `<meta property="og:url" content="${esc(meta.canonical)}" />` : "",
    meta.image ? `<meta property="og:image" content="${esc(meta.image)}" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    meta.image ? `<meta name="twitter:image" content="${esc(meta.image)}" />` : "",
    // JSON-LD: escape "<" so content can never close the script tag.
    ...meta.jsonLd.map(
      (j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`
    ),
  ];
  return tags.filter(Boolean).join("\n    ");
}
