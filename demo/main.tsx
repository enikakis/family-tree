import "@enikakis99/family-tree/style.css";
import "./style.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

// React logs an error caught by a boundary with its message, which can hold a name from a visitor's
// file. In the built page, where visitors open files, nothing is logged; a developer still sees it.
createRoot(document.getElementById("root")!, import.meta.env.DEV ? {} : { onCaughtError: () => {} }).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
