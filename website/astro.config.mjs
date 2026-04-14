import { defineConfig } from "astro/config"
import react from "@astrojs/react"
import node from "@astrojs/node"

export default defineConfig({
  output: "server",
  adapter: node({
    mode: "standalone"
  }),
  vite: {
    define: {
      'process.env.WEB_APP_SECRET': JSON.stringify(process.env.WEB_APP_SECRET || 'feynman'),
    },
    optimizeDeps: {
      exclude: ["pdf-parse", "mammoth"]
    }
  },
  integrations: [react()],
  site: 'https://feynman.is',
})
