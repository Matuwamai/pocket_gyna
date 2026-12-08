import { createBrowserRouter } from "react-router-dom";
import { AppShell } from "../components/layout/AppShell.jsx";
import { RequireAdmin, RequireAuth } from "../features/auth/guards.jsx";
import LandingPage from "../features/public/LandingPage.jsx";
import AboutPage from "../features/public/AboutPage.jsx";
import PrivacyPage from "../features/public/PrivacyPage.jsx";
import ScreeningInfoPage from "../features/public/ScreeningInfoPage.jsx";
import { NotFoundPage, PaymentCallbackPage } from "../features/public/Misc.jsx";
import LoginPage from "../features/auth/LoginPage.jsx";
import RegisterPage from "../features/auth/RegisterPage.jsx";
import DashboardPage from "../features/dashboard/DashboardPage.jsx";
import JournalPage from "../features/journal/JournalPage.jsx";
import HistoryPage from "../features/journal/HistoryPage.jsx";
import EducationPage from "../features/education/EducationPage.jsx";
import ArticlePage from "../features/education/ArticlePage.jsx";
import PricingPage from "../features/pricing/PricingPage.jsx";
import SettingsPage from "../features/settings/SettingsPage.jsx";
import AdminLayout from "../features/admin/AdminLayout.jsx";
import AdminOverview from "../features/admin/AdminOverview.jsx";
import AdminArticles from "../features/admin/AdminArticles.jsx";
import AdminAiLab from "../features/admin/AdminAiLab.jsx";
import AdminDemo from "../features/admin/AdminDemo.jsx";

export const routes = [
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <LandingPage /> },
      { path: "/about", element: <AboutPage /> },
      { path: "/privacy", element: <PrivacyPage /> },
      { path: "/screening-info", element: <ScreeningInfoPage /> },
      { path: "/education", element: <EducationPage /> },
      { path: "/education/:slug", element: <ArticlePage /> },
      { path: "/pricing", element: <PricingPage /> },
      { path: "/payment/callback", element: <PaymentCallbackPage /> },
      { path: "/auth/login", element: <LoginPage /> },
      { path: "/auth/register", element: <RegisterPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: "/app/dashboard", element: <DashboardPage /> },
          { path: "/app/journal", element: <JournalPage /> },
          { path: "/app/history", element: <HistoryPage /> },
          { path: "/app/settings", element: <SettingsPage /> },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          {
            path: "/admin",
            element: <AdminLayout />,
            children: [
              { index: true, element: <AdminOverview /> },
              { path: "articles", element: <AdminArticles /> },
              { path: "ai-lab", element: <AdminAiLab /> },
              { path: "demo", element: <AdminDemo /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
