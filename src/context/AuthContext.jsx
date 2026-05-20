import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { privateAuth } from '@/config/firebasePrivate'
import { hubAuth } from '@/config/firebaseHub'
import { HUB_BANK_EMAIL, HUB_BANK_PASSWORD } from '@/config/constants'
import { getStaffByUid } from '@/services/staffService'

const AuthContext = createContext(null)

/**
 * Provides authentication state for both private and hub Firebase instances.
 * Manages staff role, login, and logout across both auth sessions.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)       // Firebase Auth user
  const [staff, setStaff] = useState(null)     // Firestore staff document
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  /**
   * Full login flow:
   * 1. Sign in staff with privateAuth
   * 2. Fetch staff document and validate
   * 3. Sign in hub service account
   */
  const login = useCallback(async (email, password) => {
    setAuthError(null)
    try {
      // Step 1: Private auth
      const credential = await signInWithEmailAndPassword(privateAuth, email, password)
      const firebaseUser = credential.user

      // Step 2: Fetch staff document
      const staffDoc = await getStaffByUid(firebaseUser.uid)
      if (!staffDoc) throw new Error('Staff account not found. Contact your administrator.')
      if (!staffDoc.isActive) throw new Error('Your account has been deactivated. Contact your administrator.')
      if (!staffDoc.role) throw new Error('Staff role not configured. Contact your administrator.')

      // Step 3: Sign in hub service account (background)
      await signInWithEmailAndPassword(hubAuth, HUB_BANK_EMAIL, HUB_BANK_PASSWORD)

      setUser(firebaseUser)
      setStaff(staffDoc)
      return { success: true }
    } catch (err) {
      const message = mapAuthError(err)
      setAuthError(message)
      return { success: false, error: message }
    }
  }, [])

  /**
   * Logs out from both auth instances.
   */
  const logout = useCallback(async () => {
    await Promise.allSettled([signOut(privateAuth), signOut(hubAuth)])
    setUser(null)
    setStaff(null)
  }, [])

  // Watch private auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(privateAuth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const staffDoc = await getStaffByUid(firebaseUser.uid)
          if (staffDoc?.isActive) {
            setUser(firebaseUser)
            setStaff(staffDoc)
            // Ensure hub auth is active
            if (!hubAuth.currentUser) {
              await signInWithEmailAndPassword(hubAuth, HUB_BANK_EMAIL, HUB_BANK_PASSWORD)
                .catch(() => {}) // non-fatal during session restore
            }
          } else {
            await logout()
          }
        } catch {
          await logout()
        }
      } else {
        setUser(null)
        setStaff(null)
      }
      setLoading(false)
    })
    return unsub
  }, [logout])

  const isAdmin = staff?.role === 'admin'
  const isManager = staff?.role === 'manager' || isAdmin
  const isTeller = !!staff?.role

  return (
    <AuthContext.Provider value={{
      user,
      staff,
      loading,
      authError,
      login,
      logout,
      isAdmin,
      isManager,
      isTeller,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Maps Firebase auth error codes to user-friendly messages.
 */
function mapAuthError(err) {
  const code = err.code || ''
  if (code.includes('user-not-found') || code.includes('wrong-password') || code.includes('invalid-credential')) {
    return 'Invalid email or password. Please try again.'
  }
  if (code.includes('too-many-requests')) {
    return 'Too many failed attempts. Please wait a few minutes.'
  }
  if (code.includes('network-request-failed')) {
    return 'Network error. Check your connection and try again.'
  }
  return err.message || 'An unexpected error occurred.'
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
