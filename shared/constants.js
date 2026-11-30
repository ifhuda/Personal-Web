// Plain constants shared by the public site, admin and schema. No dependencies,
// so importing them never pulls zod into the public bundle.
export const SKILL_ICONS = ["network", "shield", "lock", "server", "cloud", "terminal", "settings", "activity", "code", "database", "wifi", "cpu"];
export const SKILL_LEVELS = { 1: "Familiar", 2: "Working knowledge", 3: "Proficient", 4: "Advanced" };
export const CERT_TYPES = { certification: "Certification", training: "Training", achievement: "Achievement" };
export const ACCENTS = { blue: "#4C8DFF", cyan: "#3BB8D6", indigo: "#7C8CFF", teal: "#2FBF9F" };
export const SOCIAL_PLATFORMS = ["linkedin", "github", "instagram", "x", "youtube", "facebook", "website", "credly", "other"];
export const UPLOAD_KINDS = ["projects", "certificates", "profile", "cv", "docs", "site"];
