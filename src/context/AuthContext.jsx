import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { authApi } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [authListeners, setAuthListeners] = useState([])
  // Prevent a slow mount-time /auth/me/ 401 from overwriting a newer login/register state
  const authEpochRef = useRef(0)

  const refreshUser = useCallback(async () => {
    const epoch = ++authEpochRef.current
    try {
      const data = await authApi.me()
      if (authEpochRef.current === epoch) setUser(data.user || null)
      return data.user || null
    } catch (err) {
      if ((err?.status === 401 || err?.status === 403) && authEpochRef.current === epoch) {
        setUser(null)
      }
      return null
    } finally {
      setAuthReady(true)
    }
  }, [])

  useEffect(() => {
    let active = true
    const startEpoch = authEpochRef.current
    ;(async () => {
      try {
        await authApi.initCsrf().catch(() => {})
        const data = await authApi.me()
        if (active && authEpochRef.current === startEpoch) {
          setUser(data.user || null)
        }
      } catch {
        if (active && authEpochRef.current === startEpoch) {
          setUser(null)
        }
      } finally {
        if (active) setAuthReady(true)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const registerListener = useCallback((fn) => {
    setAuthListeners((prev) => [...prev, fn])
    return () => setAuthListeners((prev) => prev.filter((item) => item !== fn))
  }, [])

  const login = useCallback(async (email, password) => {
    const data = await authApi.login({ email, password })
    authEpochRef.current += 1
    setUser(data.user)
    setAuthReady(true)
    return data.user
  }, [])

  const loginWithGoogle = useCallback(async (credential) => {
    const data = await authApi.loginWithGoogle(credential)
    authEpochRef.current += 1
    setUser(data.user)
    setAuthReady(true)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    authEpochRef.current += 1
    setUser(data.user)
    setAuthReady(true)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    authEpochRef.current += 1
    try {
      await authApi.logout()
    } finally {
      setUser(null)
      authListeners.forEach((fn) => {
        try {
          fn()
        } catch {
          // ignore listener errors
        }
      })
    }
  }, [authListeners])

  const updateProfile = useCallback(async (payload) => {
    const data = await authApi.updateProfile(payload)
    setUser(data.user)
    return data.user
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authReady,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser,
        updateProfile,
        registerLogoutListener: registerListener,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
