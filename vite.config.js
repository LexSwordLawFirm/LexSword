import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'

// Keep the repository small enough to update from GitHub's web uploader.
// Production still serves individual MP3s, one request per lesson clip.
function* lexSpeakClips() {
  const seen = new Set()
  for (let part = 1; part <= 6; part++) {
    const file = new URL('./src/Lexspeak/audio-' + part + '.json.gz', import.meta.url)
    const clips = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'))
    for (const [id, base64] of Object.entries(clips)) {
      if (!/^[a-z0-9-]+\/[a-z0-9-]+$/i.test(id) || seen.has(id)) {
        throw new Error('Invalid or duplicate LexSpeak audio ID: ' + id)
      }
      seen.add(id)
      yield ['lexspeak/audio/' + id + '.mp3', Buffer.from(base64, 'base64')]
    }
  }
  if (seen.size !== 3924) throw new Error('LexSpeak audio upload incomplete')
}

const lexSpeakAudio = {
  name: 'lexspeak-audio',
  generateBundle() {
    for (const [fileName, source] of lexSpeakClips()) {
      this.emitFile({ type: 'asset', fileName, source })
    }
  },
  configureServer(server) {
    let files
    server.middlewares.use((req, res, next) => {
      const url = req.url?.split('?')[0] || ''
      if (!url.startsWith('/lexspeak/audio/')) return next()
      files ??= new Map(lexSpeakClips())
      const bytes = files.get(url.slice(1))
      if (!bytes) return next()
      res.setHeader('Content-Type', 'audio/mpeg')
      res.setHeader('Content-Length', bytes.length)
      res.end(req.method === 'HEAD' ? undefined : bytes)
    })
  },
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/',
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), 'src'),
        'next/link': path.resolve(process.cwd(), 'src/compat/next-link.jsx'),
        'next/navigation': path.resolve(process.cwd(), 'src/compat/next-navigation.js'),
      },
    },
    define: {
      'process.env.NEXT_PUBLIC_SUPABASE_URL': JSON.stringify(env.VITE_LEXAM_SUPABASE_URL || ''),
      'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': JSON.stringify(env.VITE_LEXAM_SUPABASE_ANON_KEY || ''),
    },
    plugins: [react(), lexSpeakAudio],
  }
})
