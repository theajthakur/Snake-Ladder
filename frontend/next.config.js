module.exports = {
    allowedDevOrigins: ['rosamaria-superadmirable-nonparochially.ngrok-free.dev', "192.168.31.155"],
    async headers() {
        return [
            {
                // Rename a sound file when you change it: browsers keep the old one for 30 days.
                source: '/effects/:path*',
                headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }],
            },
        ]
    },
}
