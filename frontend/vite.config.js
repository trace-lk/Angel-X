import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import path from 'path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const fallbackUrls = {
    VITE_API_BASE_URL: 'https://angel-x.onrender.com/api',
    VITE_SERVER_BASE_URL: 'https://angel-x.onrender.com',
  }
  const resolvedEnv = {}

  for (const key of ['VITE_API_BASE_URL', 'VITE_SERVER_BASE_URL']) {
    let value = (env[key] || '').trim().replace(/^['"]|['"]$/g, '')
    if (process.env.VERCEL && (!value || /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(value))) {
      value = fallbackUrls[key]
    }
    if (value && !/^https?:\/\//i.test(value)) {
      value = `https://${value}`
    }
    if (key === 'VITE_API_BASE_URL' && value) {
      try {
        const parsed = new URL(value)
        if (parsed.pathname === '/' || parsed.pathname === '') {
          value = `${parsed.origin}/api`
        }
      } catch {
        // Validated below in production mode
      }
    }
    resolvedEnv[key] = value
  }

  if (mode === 'production') {
    for (const key of ['VITE_API_BASE_URL', 'VITE_SERVER_BASE_URL']) {
      const value = resolvedEnv[key]
      if (!value) throw new Error(`${key} must be configured for production builds`)
      if (!value.startsWith('https://')) throw new Error(`${key} must use HTTPS in production`)
      try {
        new URL(value)
      } catch {
        throw new Error(`${key} must be a valid HTTPS URL`)
      }
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    define: mode === 'production' ? {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(resolvedEnv.VITE_API_BASE_URL),
      'import.meta.env.VITE_SERVER_BASE_URL': JSON.stringify(resolvedEnv.VITE_SERVER_BASE_URL),
    } : undefined,
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('recharts')) return 'charts-vendor'
            if (id.includes('lucide-react')) return 'icons-vendor'
            if (id.includes('react-router-dom') || /[\\/]react(-dom)?[\\/]/.test(id)) return 'react-vendor'
            return undefined
          },
        },
      },
    },
    server: {
      port: 5173,
    },
  }
})
