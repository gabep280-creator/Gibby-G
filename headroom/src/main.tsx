import { createRoot } from "react-dom/client";
import { claude } from "./claude";
import { boot } from "./store";
import { App } from "./ui/App";
import "./ui/app.css";

void boot();
const start = () => createRoot(document.getElementById("root")!).render(<App />);
if (claude?.hot?.ready) claude.hot.ready(start);
else start();
