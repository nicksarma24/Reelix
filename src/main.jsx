import React from "react";
import { createRoot } from "react-dom/client";

// Self-hosted fonts — bundled by Vite, served same-origin. No Google Fonts
// dependency, so nothing to be blocked by CORS or a header-rewriting extension.
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/bebas-neue/400.css";

import App from "./App.jsx";
import { registerSW } from "./registerSW.js";

createRoot(document.getElementById("root")).render(<App />);

// Service worker only in production — never during `npm run dev`.
if (import.meta.env.PROD) registerSW();
