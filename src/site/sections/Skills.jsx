import { useContent } from "../content.js";
import { Section, SignalLevel, SKILL_ICON_MAP } from "../components/ui.jsx";

export default function Skills() {
  const { skills } = useContent();
  const groups = skills.categories
    .map((c) => ({ ...c, items: skills.items.filter((s) => s.category === c.id) }))
    .filter((g) => g.items.length);

  return (
    <Section id="skills" title="Technical skills" intro="Bars show proficiency, from familiar (one) to advanced (four).">
      <div className="grid gap-x-12 gap-y-10 sm:grid-cols-2">
        {groups.map((g) => {
          const Icon = SKILL_ICON_MAP[g.icon];
          return (
            <div key={g.id}>
              <h3 className="flex items-center gap-2 text-sm font-medium">
                {Icon && <Icon size={16} className="text-signal" aria-hidden="true" />}
                {g.name}
              </h3>
              <ul className="mt-3 space-y-2">
                {g.items.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-4 text-sm text-fog">
                    <span>{s.name}</span>
                    <SignalLevel level={s.level} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
