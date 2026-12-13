import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

import { GuestRoute, ProtectedRoute } from "@/components/auth/AuthRoutes";
import AccountSettingsPage from "@/pages/AccountSettingsPage";
import NotFoundPage from "@/pages/NotFoundPage";
import TemplateDetailPage from "@/pages/TemplateDetailPage";
import TemplatesPage from "@/pages/TemplatesPage";
import DashboardPage from "@/pages/DashboardPage";
import GeneratorPage from "@/pages/GeneratorPage";
import HomePage from "@/pages/HomePage";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import EditorPage from "@/pages/EditorPage";
import PreviewPage from "@/pages/PreviewPage";
import ProjectSettingsPage from "@/pages/ProjectSettingsPage";
import RegisterPage from "@/pages/RegisterPage";
import { IS_STATIC } from "@/static/mode";
import YourDataPage from "@/static/ui/YourDataPage";
import { useAuthStore } from "@/store/authStore";

/** Scrolls to #anchors on navigation, and to the top for plain route changes. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

const TITLES: [RegExp, string][] = [
  [/^\/$/, "WebGenius AI: build a website from a description"],
  [/^\/status$/, "System status"],
  [/^\/templates$/, "Templates"],
  [/^\/templates\/[^/]+$/, "Template preview"],
  [/^\/login$/, "Log in"],
  [/^\/register$/, "Create account"],
  [/^\/dashboard$/, "Your websites"],
  [/^\/projects\/[^/]+$/, "Website settings"],
  [/^\/projects\/[^/]+\/generate$/, "Generate with AI"],
  [/^\/projects\/[^/]+\/edit$/, "Editor"],
  [/^\/projects\/[^/]+\/preview$/, "Preview"],
  [/^\/account$/, IS_STATIC ? "Your data" : "Account"],
];

/** Gives every page its own browser tab title (helps screen readers and history). */
function TitleManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/(.)\/$/, "$1"); // GitHub Pages serves folders with a trailing slash
    const hit = TITLES.find(([re]) => re.test(path));
    const title = hit ? hit[1] : "Page not found";
    document.title = title.startsWith("WebGenius") ? title : `${title} | WebGenius AI`;
  }, [pathname]);
  return null;
}

export default function App() {
  const init = useAuthStore((s) => s.init);
  useEffect(() => {
    void init();
  }, [init]);

  return (
    <>
      <ScrollManager />
      <TitleManager />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/status" element={<HomePage />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/templates/:id" element={<TemplateDetailPage />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/projects/:id" element={<ProjectSettingsPage />} />
          <Route path="/projects/:id/generate" element={<GeneratorPage />} />
          <Route path="/projects/:id/edit" element={<EditorPage />} />
          <Route path="/projects/:id/preview" element={<PreviewPage />} />
          <Route path="/account" element={IS_STATIC ? <YourDataPage /> : <AccountSettingsPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
