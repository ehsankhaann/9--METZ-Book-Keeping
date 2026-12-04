import { useEffect } from "react";
import { NAV_ADMIN, NAV_MODULES, getAuth, navigate, useRoute } from "./app";
import Toasts from "./components/Toasts";
import Home from "./pages/Home";
import Pricing from "./pages/Pricing";
import Security from "./pages/Security";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Placeholder from "./pages/Placeholder";
import Financials from "./pages/Financials";
import Accounting from "./pages/Accounting";
import Sales from "./pages/Sales";
import Inventory from "./pages/Inventory";
import People from "./pages/People";
import Growth from "./pages/Growth";
import Inbox from "./pages/Inbox";
import Upload from "./pages/Upload";
import Documents from "./pages/Documents";
import Onboarding from "./pages/Onboarding";
import Settings from "./pages/Settings";
import Staff from "./pages/Staff";
import Admin from "./pages/Admin";
import Integrations from "./pages/Integrations";

const PUBLIC: Record<string, { title: string; el: () => React.ReactElement }> = {
  "/": { title: "METZ: AI bookkeeping, human-reviewed, for food businesses", el: () => <Home /> },
  "/index": { title: "METZ: AI bookkeeping, human-reviewed, for food businesses", el: () => <Home /> },
  "/pricing": { title: "Pricing · METZ", el: () => <Pricing /> },
  "/security": { title: "Security · METZ", el: () => <Security /> },
  "/login": { title: "Sign in · METZ", el: () => <Login /> },
};

const APP_PAGES = [...NAV_MODULES, ...NAV_ADMIN].map((n) => ({ path: `/${n.page.replace(/\.html$/, "")}`, title: n.label }));

export default function App() {
  const route = useRoute();
  const pub = PUBLIC[route];
  const appPage = APP_PAGES.find((p) => p.path === route);
  const authed = !!getAuth();

  // Auth guard for logged-in routes
  useEffect(() => {
    if (!pub && !authed) navigate("login.html");
    if (pub) document.title = pub.title;
    window.scrollTo({ top: 0 });
  }, [route, pub, authed]);

  let content: React.ReactElement;
  if (pub) content = pub.el();
  else if (!authed) content = <div />;
  else if (route === "/dashboard") content = <Dashboard />;
  else if (route === "/financials") content = <Financials />;
  else if (route === "/accounting") content = <Accounting />;
  else if (route === "/sales") content = <Sales />;
  else if (route === "/inventory" || route === "/assets") content = <Inventory />;
  else if (route === "/people") content = <People />;
  else if (route === "/growth") content = <Growth />;
  else if (route === "/inbox") content = <Inbox />;
  else if (route === "/upload") content = <Upload />;
  else if (route === "/documents") content = <Documents />;
  else if (route === "/onboarding") content = <Onboarding />;
  else if (route === "/settings" || route === "/setup") content = <Settings />;
  else if (route === "/staff") content = <Staff />;
  else if (route === "/admin") content = <Admin />;
  else if (route === "/integrations") content = <Integrations />;
  else content = <Placeholder title={appPage?.title ?? "Not found"} />;

  return (
    <>
      <div key={route}>{content}</div>
      <Toasts />
    </>
  );
}
