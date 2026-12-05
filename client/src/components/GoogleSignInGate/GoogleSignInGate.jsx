import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import './GoogleSignInGate.css'

export default function GoogleSignInGate({ theme, onToggleTheme, onSignIn }) {
  const [clientId, setClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '')
  const [gsiReady, setGsiReady] = useState(false)
  const [error, setError] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const [showDemoModal, setShowDemoModal] = useState(false)
  const [demoName, setDemoName] = useState('')
  const [demoEmail, setDemoEmail] = useState('')
  const googleBtnRef = useRef(null)

  // Fetch server-side Google Client ID if not set in Vite env
  useEffect(() => {
    if (clientId) return
    axios
      .get('/api/auth/config')
      .then((res) => {
        if (res.data?.googleClientId) {
          setClientId(res.data.googleClientId)
        }
      })
      .catch(() => {})
  }, [clientId])

  // Initialize official Google Identity Services button when clientId + script are ready
  useEffect(() => {
    if (!clientId) return

    let attempts = 0
    const interval = setInterval(() => {
      attempts += 1
      if (window.google?.accounts?.id && googleBtnRef.current) {
        clearInterval(interval)
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: async (response) => {
              if (!response?.credential) return
              setVerifying(true)
              setError(null)
              try {
                const res = await axios.post('/api/auth/google', {
                  credential: response.credential
                })
                if (res.data?.user) {
                  onSignIn(res.data.user)
                } else {
                  setError('Google authentication failed. Please try again.')
                }
              } catch (err) {
                setError(err.response?.data?.error || 'Could not verify Google sign-in.')
              } finally {
                setVerifying(false)
              }
            }
          })
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: theme === 'dark' ? 'filled_black' : 'outline',
            size: 'large',
            shape: 'rectangular',
            text: 'continue_with',
            width: 320
          })
          setGsiReady(true)
        } catch (err) {
          console.warn('Google Identity initialization error:', err)
        }
      } else if (attempts > 30) {
        clearInterval(interval)
      }
    }, 200)

    return () => clearInterval(interval)
  }, [clientId, theme, onSignIn])

  const handleFallbackGoogleClick = () => {
    setError(null)
    setShowDemoModal(true)
  }

  const handleDemoSubmit = (e) => {
    e.preventDefault()
    const cleanEmail = demoEmail.trim() || 'student@gmail.com'
    const cleanName = demoName.trim() || cleanEmail.split('@')[0]
    onSignIn({
      id: `local_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      picture: '',
      provider: 'google-local',
      verified: true
    })
  }

  const handleQuickDemoSignIn = () => {
    onSignIn({
      id: 'demo_student_01',
      name: 'Ayush Patil',
      email: 'ayush.student@gmail.com',
      picture: '',
      provider: 'google-demo',
      verified: true
    })
  }

  return (
    <div className="auth-gate-wrapper">
      <span className="chaos-sticker sticker-1" aria-hidden="true">🎓</span>
      <span className="chaos-sticker sticker-2" aria-hidden="true">✨</span>
      <span className="chaos-sticker sticker-4" aria-hidden="true">📚</span>
      <span className="chaos-sticker sticker-5" aria-hidden="true">🧠</span>

      <div className="auth-gate-topbar">
        <div className="auth-brand-pill">🎓 CLARIVID AI</div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>

      <main className="auth-gate-card" role="main" aria-labelledby="auth-gate-title">
        <div className="auth-badge-row">
          <span className="auth-pill-tag">FACT-AUDITED AI TUTOR</span>
          <span className="auth-pill-tag auth-pill-tag--accent">ANIMATED VIDEO STUDIO</span>
        </div>

        <h1 id="auth-gate-title" className="auth-gate-title">
          SIGN IN TO CLARIVID
        </h1>
        <p className="auth-gate-subtitle">
          Authenticate with your Google account to generate 5-scene exam storyboards, solve checkpoint quizzes, and render topic-specific animated videos.
        </p>

        <ul className="auth-feature-list">
          <li>✅ <strong>Fact-Audited Lessons</strong> with AI Critic confidence scoring</li>
          <li>🎯 <strong>Checkpoint Quizzes</strong> for active recall before video rendering</li>
          <li>🎬 <strong>60fps Animated Video Studio</strong> with voiceover &amp; .webm export</li>
        </ul>

        {error && (
          <div className="auth-error-box" role="alert">
            ⚠️ {error}
          </div>
        )}

        <div className="auth-action-area">
          {clientId ? (
            <div className="auth-google-official">
              <div ref={googleBtnRef} className="auth-gsi-slot" />
              {!gsiReady && (
                <p className="auth-loading-note">Loading Google Sign-In...</p>
              )}
              {verifying && (
                <p className="auth-loading-note">Verifying Google session...</p>
              )}
            </div>
          ) : (
            <div className="auth-fallback-box">
              <button
                type="button"
                className="google-signin-btn"
                onClick={handleFallbackGoogleClick}
              >
                <svg className="google-g-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span>Continue with Google</span>
              </button>
              <p className="auth-config-hint">
                OAuth Client ID not set in <code>VITE_GOOGLE_CLIENT_ID</code> — using local Google Account picker.
              </p>
            </div>
          )}
        </div>
      </main>

      {showDemoModal && (
        <div className="auth-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="google-picker-title">
          <div className="auth-modal-card">
            <div className="auth-modal-header">
              <div className="auth-modal-google-brand">
                <svg className="google-g-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                </svg>
                <span id="google-picker-title">Choose a Google Account</span>
              </div>
              <button
                type="button"
                className="auth-modal-close"
                aria-label="Close sign in dialog"
                onClick={() => setShowDemoModal(false)}
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              className="auth-account-row"
              onClick={handleQuickDemoSignIn}
            >
              <span className="auth-avatar-circle">A</span>
              <span className="auth-account-meta">
                <strong>Ayush Patil</strong>
                <small>ayush.student@gmail.com</small>
              </span>
              <span className="auth-account-arrow">➔</span>
            </button>

            <div className="auth-divider"><span>OR USE ANOTHER GMAIL</span></div>

            <form onSubmit={handleDemoSubmit} className="auth-manual-form">
              <input
                type="text"
                placeholder="Full Name (e.g. Ayush Patil)"
                value={demoName}
                onChange={(e) => setDemoName(e.target.value)}
                required
              />
              <input
                type="email"
                placeholder="Gmail Address (e.g. name@gmail.com)"
                value={demoEmail}
                onChange={(e) => setDemoEmail(e.target.value)}
                required
              />
              <button type="submit" className="auth-submit-btn">
                Sign In &amp; Open ClariVid ➔
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
