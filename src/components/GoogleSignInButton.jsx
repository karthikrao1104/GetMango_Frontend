import { useEffect, useRef, useState } from 'react'
import { authApi } from '../api/client.js'
import { GOOGLE_CLIENT_ID } from '../config/siteConfig.js'
import { useAuth } from '../context/AuthContext.jsx'

const GIS_SCRIPT_ID = 'google-identity-services-script'
const GIS_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Google Sign-In is only available in the browser.'))
      return
    }
    if (window.google?.accounts?.id) {
      resolve()
      return
    }
    const existing = document.getElementById(GIS_SCRIPT_ID)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In.')), { once: true })
      return
    }
    const script = document.createElement('script')
    script.id = GIS_SCRIPT_ID
    script.src = GIS_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Failed to load Google Sign-In.'))
    document.head.appendChild(script)
  })
}

export function GoogleSignInButton({ onSuccess, onError, text = 'continue_with' }) {
  const { loginWithGoogle } = useAuth()
  const btnContainerRef = useRef(null)
  const onSuccessRef = useRef(onSuccess)
  const onErrorRef = useRef(onError)

  const [clientId, setClientId] = useState(GOOGLE_CLIENT_ID)
  const [configLoading, setConfigLoading] = useState(!GOOGLE_CLIENT_ID)
  const [scriptFailed, setScriptFailed] = useState(false)
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    onSuccessRef.current = onSuccess
    onErrorRef.current = onError
  }, [onSuccess, onError])

  // If VITE_GOOGLE_CLIENT_ID is empty, check the backend for GOOGLE_OAUTH_CLIENT_ID
  useEffect(() => {
    if (GOOGLE_CLIENT_ID) return undefined
    let active = true
    authApi
      .getGoogleConfig()
      .then((data) => {
        if (!active) return
        if (data?.enabled && data?.client_id) {
          setClientId(data.client_id)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setConfigLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!clientId || !btnContainerRef.current) return undefined
    let active = true

    loadGoogleScript()
      .then(() => {
        if (!active || !btnContainerRef.current || !window.google?.accounts?.id) return
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              onErrorRef.current?.('Google sign-in did not return a credential. Please try again.')
              return
            }
            setVerifying(true)
            onErrorRef.current?.('')
            try {
              const user = await loginWithGoogle(response.credential)
              onSuccessRef.current?.(user)
            } catch (err) {
              onErrorRef.current?.(err?.message || 'Google sign-in failed. Please try again.')
            } finally {
              if (active) setVerifying(false)
            }
          },
          cancel_on_tap_outside: true,
        })
        btnContainerRef.current.innerHTML = ''
        window.google.accounts.id.renderButton(btnContainerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text,
          width: Math.min(360, btnContainerRef.current.offsetWidth || 320),
          logo_alignment: 'left',
        })
      })
      .catch(() => {
        if (active) setScriptFailed(true)
      })

    return () => {
      active = false
    }
  }, [clientId, loginWithGoogle, text])

  if (configLoading) {
    return null
  }

  return (
    <div className="google-auth-section">
      <div className="auth-divider" role="separator">
        <span>or</span>
      </div>

      {!clientId ? (
        <div className="google-setup-note" role="status">
          <button type="button" className="btn btn-outline btn-block" disabled>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.07.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.29a7.17 7.17 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75z" />
            </svg>
            Continue with Google
          </button>
          <p className="field-hint" style={{ textAlign: 'center', marginTop: 8, marginBottom: 0 }}>
            Add your free Google OAuth Client ID (<code>GOOGLE_OAUTH_CLIENT_ID</code> in <code>backend/.env</code>) to activate Gmail login.
          </p>
        </div>
      ) : scriptFailed ? (
        <p className="field-hint" style={{ textAlign: 'center', marginBottom: 0 }}>
          Unable to load Google Sign-In right now. Please sign in with email and password or check your connection.
        </p>
      ) : (
        <div className="google-btn-wrap">
          <div ref={btnContainerRef} className="google-btn-host" />
          {verifying ? (
            <p className="field-hint" style={{ textAlign: 'center', marginTop: 8, marginBottom: 0 }}>
              Signing you in with Google…
            </p>
          ) : null}
        </div>
      )}
    </div>
  )
}
