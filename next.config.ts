import type { NextConfig } from 'next'

const config: NextConfig = {
  poweredByHeader: false,
  // Do not let the dev server write its own AGENTS.md into this repository
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Check-in links carry a code, so other sites must not see them
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()' },
      ],
    }]
  },
}

export default config
