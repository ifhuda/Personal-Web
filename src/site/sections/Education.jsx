import { useContent } from "../content.js";
import { Section } from "../components/ui.jsx";

export default function Education() {
  const { education } = useContent();
  return (
    <Section id="education" title="Education">
      <ul className="space-y-8">
        {education.map((e) => (
          <li key={e.id} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <p className="text-sm text-fog">{[e.startYear, e.graduationYear].filter(Boolean).join(" – ")}</p>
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
