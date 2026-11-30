import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, Outlet, RouterProvider } from "react-router";
import "../styles/site.css";
import { AdminProvider, useAdmin } from "./store.jsx";
import { ConfirmProvider, Spinner, ToastProvider } from "./ui.jsx";
import Shell from "./Shell.jsx";
import Login from "./pages/Login.jsx";
import Overview from "./pages/Overview.jsx";
import Collection from "./pages/Collection.jsx";
import CvPage from "./pages/CvPage.jsx";
import MediaPage from "./pages/MediaPage.jsx";
import { ProfilePage, SettingsPage } from "./pages/ProfileSettings.jsx";
import CategoryManager from "./CategoryManager.jsx";
import { projectsConfig, experienceConfig, clientsConfig, certificationsConfig, educationConfig, skillsConfig } from "./collections.jsx";

// Admin pages are client-only; authentication is enforced by every /api endpoint,
// not by hiding this UI (it contains no secrets and no content until signed in).
function Gate() {
  const { status } = useAdmin();
  if (status === "loading") return <div className="grid min-h-screen place-items-center"><Spinner label="Checking your session" /></div>;
  if (status === "anon") return <Login />;
  return <Shell />;
}

function Root() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AdminProvider>
          <Outlet />
        </AdminProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}

const router = createBrowserRouter(
  [
    {
      element: <Root />,
      children: [
        {
          element: <Gate />,
          children: [
            { index: true, element: <Overview /> },
            { path: "profile", element: <ProfilePage /> },
            { path: "projects", element: <Collection key="projects" config={projectsConfig} extra={<CategoryManager fileKey="projects" itemNoun="project" />} /> },
            { path: "experience", element: <Collection key="experience" config={experienceConfig} /> },
            { path: "clients", element: <Collection key="clients" config={clientsConfig} /> },
            { path: "skills", element: <Collection key="skills" config={skillsConfig} extra={<CategoryManager fileKey="skills" itemNoun="skill" withIcon />} /> },
            { path: "certifications", element: <Collection key="certifications" config={certificationsConfig} /> },
            { path: "education", element: <Collection key="education" config={educationConfig} /> },
            { path: "cv", element: <CvPage /> },
            { path: "media", element: <MediaPage /> },
            { path: "settings", element: <SettingsPage /> },
            { path: "login", element: <Navigate to="/" replace /> },
            { path: "*", element: <Navigate to="/" replace /> },
          ],
        },
      ],
    },
  ],
  { basename: "/admin" }
);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
