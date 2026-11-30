import { useContent } from "../content.js";
import Hero from "../sections/Hero.jsx";
import About from "../sections/About.jsx";
import Skills from "../sections/Skills.jsx";
import Experience from "../sections/Experience.jsx";
import ClientWork from "../sections/ClientWork.jsx";
import Projects from "../sections/Projects.jsx";
import Certifications from "../sections/Certifications.jsx";
import Education from "../sections/Education.jsx";
import Contact from "../sections/Contact.jsx";

// Order of the home page. Each section can be hidden in Website settings.
const SECTIONS = [
  ["about", About],
  ["experience", Experience],
  ["clients", ClientWork],
  ["projects", Projects],
  ["certifications", Certifications],
  ["skills", Skills],
  ["education", Education],
  ["contact", Contact],
];

export default function Home() {
  const { settings } = useContent();
  return (
    <>
      <Hero />
      <div className="divide-y divide-line/50">
        {SECTIONS.filter(([key]) => settings.sections[key] !== false).map(([key, Component]) => (
          <Component key={key} />
        ))}
      </div>
    </>
  );
}
