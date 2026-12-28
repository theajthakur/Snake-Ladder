const redirects = require('./redirects')

module.exports = {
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
