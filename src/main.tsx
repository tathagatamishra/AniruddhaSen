
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import "./styles/index.css";
import { applySettings } from "./app/lib/theme";

applySettings();

  createRoot(document.getElementById("root")!).render(<App />);
  