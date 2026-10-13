/// <reference types="vitest/config" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import rootPackage from "../package.json" with { type: "json" };

const API_ORIGIN = "http://127.0.0.1:8787";

export default defineConfig({
	plugins: [react(), tailwindcss()],
	define: {
		__APP_VERSION__: JSON.stringify(rootPackage.version),
	},
	server: {
		port: 5173,
		proxy: {
			"/api": API_ORIGIN,
			"/health": API_ORIGIN,
		},
	},
	build: {
		sourcemap: true,
	},
	test: {
		environment: "jsdom",
		include: ["src/**/*.test.{ts,tsx}"],
	},
});
