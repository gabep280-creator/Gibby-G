import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// The build is one self-contained HTML file: open it, host it anywhere, or publish it as a page.
export default defineConfig({ plugins: [react(), viteSingleFile()] });
