import { useContent, formatPeriod } from "../content.js";
import { Section, Tags } from "../components/ui.jsx";

export default function Experience() {
  const { experience } = useContent();
  return (
    <Section id="experience" title="Experience">
      <ol className="space-y-14 border-l border-line pl-8">
        {experience.map((e) => (
          <li key={e.id} className="relative">
            <span
              aria-hidden="true"
              className={`absolute -left-[37px] top-2 h-2.5 w-2.5 rounded-full ${e.endDate ? "bg-line" : "bg-signal"}`}
            />
            <p className="text-sm text-fog">{formatPeriod(e.startDate, e.endDate)}</p>
            <h3 className="type-heading mt-1 text-lg">{e.position}</h3>
            {(e.company || e.employmentType) && (
              <p className="text-fog">
                {e.company}
                {e.employmentType && <span>{e.company ? ` (${e.employmentType.toLowerCase()})` : e.employmentType}</span>}
              </p>
            )}
            {e.summary && <p className="mt-4 max-w-prose">{e.summary}</p>}
            {e.responsibilities.length > 0 && (
              <ul className="mt-4 max-w-prose list-disc space-y-1.5 pl-5 text-sm text-fog marker:text-line">
                {e.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
            {e.achievements.length > 0 && (
              <ul className="mt-4 max-w-prose list-disc space-y-1.5 pl-5 text-sm marker:text-signal">
                {e.achievements.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
            <Tags items={e.technologies} className="mt-4" />
          </li>
        ))}
      </ol>
    </Section>
  );
}
