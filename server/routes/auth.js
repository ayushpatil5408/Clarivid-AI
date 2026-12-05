import express from 'express'

const router = express.Router()

router.get('/config', (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID || ''
  res.json({
    googleClientId: clientId,
    configured: Boolean(clientId)
  })
})

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body || {}
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'Google ID token credential is required' })
    }

    const verifyResp = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    )
    if (!verifyResp.ok) {
      return res.status(401).json({ error: 'Invalid or expired Google credential' })
    }

    const payload = await verifyResp.json()
    const expectedClientId = process.env.GOOGLE_CLIENT_ID || process.env.VITE_GOOGLE_CLIENT_ID
    if (expectedClientId && payload.aud !== expectedClientId) {
      return res.status(401).json({ error: 'Google token audience mismatch' })
    }

    const isEmailVerified = payload.email_verified === 'true' || payload.email_verified === true
    if (!isEmailVerified) {
      return res.status(401).json({ error: 'Google account email is not verified' })
    }

    return res.json({
      user: {
        id: payload.sub,
        name: payload.name || payload.email?.split('@')[0] || 'Student',
        email: payload.email || '',
        picture: payload.picture || '',
        provider: 'google',
        verified: true
      }
    })
  } catch (err) {
    console.error('[Auth] Google token verification failed:', err.message)
    return res.status(500).json({ error: 'Authentication verification failed' })
  }
})

export default router
