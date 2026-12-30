const redirects = require('./redirects')

module.exports = {
    // MODE=DEV turns on the debug panel of the play pages. Never set it on the live site.
    env: { MODE: process.env.MODE ?? '' },
    allowedDevOrigins: ['rosamaria-superadmirable-nonparochially.ngrok-free.dev', "192.168.31.155"],
    async redirects() {
        return redirects
    },
    async headers() {
        return [
            {
                // Rename a sound or video file when you change it: browsers keep the old one for 30 days.
                source: '/:folder(effects|video)/:path*',
                headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }],
            },
        ]
    },
}
