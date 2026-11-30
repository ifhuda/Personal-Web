import { useContent } from "../content.js";
import { RichText, Section } from "../components/ui.jsx";

export default function About() {
  const { profile } = useContent();
  return (
    <Section id="about" title="About" intro={profile.location}>
      <div className="grid gap-10 md:grid-cols-3">
        <RichText text={profile.about} className="max-w-prose md:col-span-2" />
        {profile.focus.length > 0 && (
          <div className="text-sm">
            <h3 className="font-medium">Focus</h3>
            <ul className="mt-3 space-y-2 text-fog">
              {profile.focus.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Section>
  );
}
