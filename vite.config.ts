import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))

/** The one swap: the app's Supabase client becomes the in-browser one. */
const inBrowserSupabase: Plugin = {
  name: 'in-browser-supabase',
  enforce: 'pre',
  async resolveId(source, importer, options) {
    if (!source.endsWith('/supabase') || !importer?.includes('/app/src/')) return null
    const found = await this.resolve(source, importer, { ...options, skipSelf: true })
    return found?.id.endsWith('/app/src/lib/supabase.ts') ? at('./src/phone/supabase.ts') : null
  },
}

/** Link previews need full addresses. Vercel says where it deployed to; set SITE_URL anywhere else. */
const site = process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
const linkPreview: Plugin = {
  name: 'link-preview',
  transformIndexHtml: (html) => html.replaceAll('%SITE%', site ?? ''),
}

export default defineConfig({
  plugins: [linkPreview, inBrowserSupabase, react(), tailwindcss()],
  optimizeDeps: { exclude: ['@electric-sql/pglite'] },
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      input: { main: at('./index.html'), phone: at('./phone.html') },
      // The cutaway reads component names from the running app.
      output: { keepNames: true },
    },
  },
})
