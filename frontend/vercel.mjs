// Vercel runs this file while building. It sends every /api request on to the
// backend, so the browser sees a single site and the login cookie works in
// every browser. The address comes from the BACKEND_URL setting in Vercel.
const backend = (process.env.BACKEND_URL ?? '').trim().replace(/\/+$/, '')

if (!/^https:\/\/[^/]+$/.test(backend)) {
  throw new Error(
    'Set BACKEND_URL in Vercel to the backend address, such as https://<name>.onrender.com',
  )
}

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    { source: '/api/:path*', destination: `${backend}/api/:path*` },
    // React Router handles every other address, so refreshing a page works.
    { source: '/(.*)', destination: '/index.html' },
  ],
}
