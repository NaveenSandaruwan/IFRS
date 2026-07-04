import path from "path"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

const isTest = process.env.NODE_ENV === "test" || !!process.env.VITEST

// https://vite.dev/config/
export default defineConfig({
  plugins: isTest ? [react()] : [react(), tailwindcss()],
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src"), }
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    pool: "vmForks",
    maxWorkers: 1,
    globals: true,
    env: {
      VITE_API_BASE_URL: "http://localhost:5127/api",
    },
  },
})
