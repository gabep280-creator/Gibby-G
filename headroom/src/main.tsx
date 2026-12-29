import { createRoot } from "react-dom/client";
import { claude } from "./claude";
import { boot } from "./store";
import { App } from "./ui/App";
import { Oops } from "./ui/Oops";
import "./ui/fonts.css";
import "./ui/app.css";

void boot();
const start = () => createRoot(document.getElementById("root")!).render(<Oops><App /></Oops>);
if (claude?.hot?.ready) claude.hot.ready(start);
else start();
