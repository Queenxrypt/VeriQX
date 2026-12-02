import { useEffect, useState } from "react";

import { Brand } from "./pages/Brand.js";
import { Landing } from "./pages/Landing.js";
import { Workspace } from "./pages/Workspace.js";

// Hash routing (#/app, #/brand), so a static host needs no rewrite rules for pages.
// Any other hash (#what, #how, ...) is an in-page anchor on the landing page.
type Route = "landing" | "app" | "brand";

function routeFromHash(hash: string): Route {
  if (hash.startsWith("#/app")) return "app";
  if (hash.startsWith("#/brand")) return "brand";
  return "landing";
}

export function App(): JSX.Element {
  const [route, setRoute] = useState<Route>(() => routeFromHash(window.location.hash));

  useEffect(() => {
    const onHash = (): void => {
      const next = routeFromHash(window.location.hash);
      setRoute((prev) => {
        if (prev !== next) window.scrollTo(0, 0);
        return next;
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  if (route === "app") return <Workspace />;
  if (route === "brand") return <Brand />;
  return <Landing />;
}
