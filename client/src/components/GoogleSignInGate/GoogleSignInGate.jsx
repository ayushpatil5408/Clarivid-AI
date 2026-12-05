import React, { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import ThemeToggle from '../ThemeToggle/ThemeToggle'
import './GoogleSignInGate.css'

const FALLBACK_CLIENT_ID = '579960742199-1hha3dtp35f7ahlpo6mekqkni63v87ot.apps.googleusercontent.com'

export default function GoogleSignInGate({ theme, onToggleTheme, onSignIn }) {
  const [clientId, setClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '')
  const [gsiReady, setGsiReady] = useState(false)
  const [error, setError] = useState(null)
  const [verifying, setVerifying] = useState(false)
  const googleBtnRef = useRef(null)

  // Fetch server-side Google Client ID if not set in Vite env
  useEffect(() => {
    if (clientId) return
    axios
      .get('/api/auth/config')
      .then((res) => {
        setClientId(res.data?.googleClientId || FALLBACK_CLIENT_ID)
      })
      .catch(() => {
        setClientId(FALLBACK_CLIENT_ID)
      })
  }, [clientId])

  // Initialize official Google Identity Services button (strict Google OAuth only)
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
              if (!response?.credential) {
                setError('Google did not return an authorization credential.')
                return
              }
              setVerifying(true)
              setError(null)
              try {
                const res = await axios.post('/api/auth/google', {
                  credential: response.credential
                })
                if (res.data?.user && res.data.user.verified) {
                  onSignIn(res.data.user)
                } else {
                  setError('Google account email could not be verified.')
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
          setError('Could not initialize Google Sign-In. Please reload.')
        }
      } else if (attempts > 35) {
        clearInterval(interval)
        setError('Google Sign-In failed to load. Please check your internet connection or disable ad-blockers.')
      }
    }, 200)

    return () => clearInterval(interval)
  }, [clientId, theme, onSignIn])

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
          Sign in with your authorized Google account to generate 5-scene exam storyboards, solve checkpoint quizzes, and render topic-specific animated videos.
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
          <div className="auth-google-official">
            <div ref={googleBtnRef} className="auth-gsi-slot" />
            {!gsiReady && !error && (
              <p className="auth-loading-note">Loading Google Sign-In...</p>
            )}
            {verifying && (
              <p className="auth-loading-note">Verifying Google authorization...</p>
            )}
          </div>
          <p className="auth-config-hint">
            Protected by Google OAuth 2.0 — only Google-authorized emails are permitted.
          </p>
        </div>
      </main>
    </div>
  )
}
