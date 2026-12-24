import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router";
import { ContentContext } from "./content.js";
import { getMeta } from "./meta.js";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import Projects from "./pages/Projects.jsx";
import ProjectDetail from "./pages/ProjectDetail.jsx";
import Resume from "./pages/Resume.jsx";
import NotFound from "./pages/NotFound.jsx";
import Privacy from "./pages/Privacy.jsx";

function TitleSync({ content }) {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = getMeta(pathname, content).title;
  }, [pathname, content]);
  return null;
}

export function SiteRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/projects" element={<Projects />} />
        <Route path="/projects/:slug" element={<ProjectDetail />} />
        <Route path="/resume" element={<Resume />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

export default function App({ content, syncTitle = true }) {
  return (
    <ContentContext.Provider value={content}>
      {syncTitle && <TitleSync content={content} />}
      <SiteRoutes />
    </ContentContext.Provider>
  );
}
