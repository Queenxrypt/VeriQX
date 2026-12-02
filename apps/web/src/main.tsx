import React from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/inter-tight/index.css";
import "@fontsource-variable/geist-mono/index.css";

import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/brand.css";
import "./styles/landing.css";
import "./styles/workspace.css";

import { App } from "./App.js";

const container = document.getElementById("root");
if (!container) {
  throw new Error("Root element #root not found");
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
