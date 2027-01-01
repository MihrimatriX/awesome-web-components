import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./app.css";
import { itemBySlug } from "./site/catalogue";
import { FullView } from "./site/FullView";
import { applyTheme, currentTheme } from "./site/theme";

const container = document.getElementById("root");
if (!container) throw new Error("Missing #root element");

applyTheme(currentTheme());
const fullViewItem = itemBySlug(new URLSearchParams(window.location.search).get("view") ?? "");

createRoot(container).render(
  <StrictMode>{fullViewItem ? <FullView item={fullViewItem} /> : <App />}</StrictMode>,
);
