import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const isCreator = process.env.VITE_APP_MODE === 'creator'

function creatorBrandPlugin() {
  const replacements = [
    // Icons
    [/href="\/icon-192\.png"/g, 'href="/icon-creator-192.png"'],
    // Manifest
    ['href="/manifest.json"', 'href="/manifest-creator.json"'],
    // Title
    [/<title>.*?<\/title>/, '<title>Scale — Where Experience Creators Grow</title>'],
    // Meta description
    ['content="Find your song again. Play it. Turn the volume up. Press Play helps you rediscover what makes you come alive, build courage to pursue it, and turn it into a life you love."',
     'content="Where experience creators grow. Design, fill, and scale transformational experiences."'],
    // OG
    ['content="Press Play — Find Your Flow"', 'content="Scale — Where Experience Creators Grow"'],
    ['content="Safety × Expression = experiences you love. Gamified courage challenges, daily practices, and a community that helps you feel more alive."',
     'content="Design, fill, and scale transformational experiences. The OS for experience creators."'],
    ['content="https://pressplay.nichuzz.com"', 'content="https://create.nichuzz.com"'],
    ['content="https://pressplay.nichuzz.com/icon-512.png"', 'content="https://create.nichuzz.com/icon-creator-512.png"'],
    // Twitter
    ['content="Press Play — Find Your Flow"', 'content="Scale — Where Experience Creators Grow"'],
    // Apple
    ['content="Press Play"', 'content="Scale"'],
    // JSON-LD: swap all remaining Press Play refs
    [/"name": "Press Play"/g, '"name": "Scale"'],
    [/"url": "https:\/\/pressplay\.nichuzz\.com"/g, '"url": "https://create.nichuzz.com"'],
    ['"logo": "https://pressplay.nichuzz.com/icon-512.png"', '"logo": "https://create.nichuzz.com/icon-creator-512.png"'],
    ['"applicationCategory": "LifestyleApplication"', '"applicationCategory": "BusinessApplication"'],
    ['Live your ikigai. Safety × Expression = experiences you love. Stack enough and you have a life you love.',
     'Where experience creators grow. Design, fill, and scale transformational experiences.'],
    ['Live your ikigai. Safety × Expression = experiences you love.',
     'Where experience creators grow. Design, fill, and scale transformational experiences.'],
    // Remove consumer FAQ schema (between last Organization LD+JSON closing and PWA comment)
    [/<script type="application\/ld\+json">\s*\{\s*"@context":\s*"https:\/\/schema\.org",\s*"@type":\s*"FAQPage"[\s\S]*?<\/script>/,
     ''],
    // Splash screen
    [/<span class="word-press">PRESS<\/span>\s*\n?\s*<span class="word-play">PLAY<\/span>/,
     '<span class="word-press" style="font-size:2.4rem;letter-spacing:4px">SCALE</span>'],
  ]

  return {
    name: 'creator-brand',
    transformIndexHtml(html) {
      if (!isCreator) return html
      for (const [find, replace] of replacements) {
        if (find instanceof RegExp) {
          html = html.replace(find, replace)
        } else {
          html = html.split(find).join(replace)
        }
      }
      return html
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), creatorBrandPlugin()],
  // base defaults to '/' — required for Vercel SPA deep links
  // Electron builds override via CLI: vite build --base ./
  server: {
    host: true, // Allow access from network (for mobile testing)
    allowedHosts: ['.ngrok-free.app', '.ngrok.io', '.ngrok-free.dev'],
  },
})

