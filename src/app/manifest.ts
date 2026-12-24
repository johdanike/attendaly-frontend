import type { MetadataRoute } from 'next'

/** Lets people keep Attendaly on their home screen like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Attendaly', short_name: 'Attendaly', description: 'Attendance, queues and events, with proof that people were there.',
    start_url: '/app', scope: '/', display: 'standalone', background_color: '#fafafa', theme_color: '#0f5660',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Scan a code', url: '/app/scan' }],
  }
}
