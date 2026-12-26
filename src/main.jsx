import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App.jsx";

import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/components.css";
import "./styles/search.css";
import "./styles/code.css";
import "./styles/home.css";
import "./styles/modules.css";
import "./styles/downloads.css";
import "./styles/docs.css";
import "./styles/javadoc.css";
import "./styles/showcase.css";
import "./styles/motion.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>
);
