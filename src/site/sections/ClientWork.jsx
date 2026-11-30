import { useContent } from "../content.js";
import { Section } from "../components/ui.jsx";

export default function ClientWork() {
  const { clients } = useContent();
  if (!clients.length) return null;
  return (
    <Section id="clients" title="Client work" intro="Implementations and migrations for enterprise and government organisations since 2023. Client names are withheld for confidentiality.">
      <ul className="divide-y divide-line/70 border-y border-line/70">
        {clients.map((c) => (
          <li key={c.id} className="grid gap-1 py-5 md:grid-cols-[minmax(0,15rem)_1fr_auto] md:gap-8">
            <div>
              <h3 className="font-medium">{c.client}</h3>
              {c.segment && <p className="text-sm text-fog">{c.segment}</p>}
            </div>
            <p className="max-w-prose text-sm text-fog">{c.work}</p>
            {c.type && <p className="text-sm text-signal md:text-right">{c.type}</p>}
          </li>
        ))}
      </ul>
    </Section>
  );
}
