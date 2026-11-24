import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { createHTTPApi } from "./api";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("MuseBoard root is missing");

const client = createHTTPApi();
createRoot(root).render(
  <StrictMode>
    <App client={client} />
  </StrictMode>,
);
