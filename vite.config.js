import { defineConfig } from 'vite'
import vercel from './vercel.json' with { type: 'json' }

// Exercise the same browser policies locally as on the deployed site.
const headers = Object.fromEntries(vercel.headers[0].headers.map(({ key, value }) => [key, value]))

export default defineConfig({
  preview: { headers },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three-core', test: /three\.core\.js/ }],
        },
      },
    },
  },
})
