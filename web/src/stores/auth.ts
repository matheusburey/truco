import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface Player {
  player_id: string
  email: string
  display_name: string
  created_at: string
}

export interface AuthResponse {
  player_id: string
  display_name: string
  access_token: string
  refresh_token: string
}

const STORAGE_ACCESS_TOKEN = 'auth_access_token'
const STORAGE_REFRESH_TOKEN = 'auth_refresh_token'
const STORAGE_PLAYER = 'auth_player'
const STORAGE_TOKEN_EXPIRES = 'auth_token_expires'

export const useAuthStore = defineStore('auth', () => {
  // State
  const currentPlayer = ref<Player | null>(null)
  const accessToken = ref<string | null>(null)
  const refreshToken = ref<string | null>(null)
  const isAuthenticating = ref(false)
  const authError = ref<string | null>(null)
  const refreshPromise = ref<Promise<boolean> | null>(null)

  // Getters
  const isAuthenticated = computed(() => !!accessToken.value && !!currentPlayer.value)
  const isLoggedIn = computed(() => isAuthenticated.value)

  // Token expiry estimation (15 minutes = 900 seconds)
  const getTokenExpiry = () => {
    const expiresAt = localStorage.getItem(STORAGE_TOKEN_EXPIRES)
    if (expiresAt) {
      return parseInt(expiresAt, 10)
    }
    return Date.now() + 900 * 1000 // 15 minutes default
  }

  const setTokenExpiry = () => {
    const expiresAt = Date.now() + 900 * 1000 // 15 minutes
    localStorage.setItem(STORAGE_TOKEN_EXPIRES, expiresAt.toString())
  }

  const isTokenExpired = () => {
    // Refresh 1 minute before actual expiry
    const bufferMs = 60 * 1000
    return Date.now() + bufferMs > getTokenExpiry()
  }

  // API helpers
  const apiCall = async (
    url: string,
    options: RequestInit = {}
  ): Promise<any> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (options.headers instanceof Headers) {
      options.headers.forEach((value, key) => {
        headers[key] = value
      })
    } else if (options.headers) {
      Object.assign(headers, options.headers)
    }

    if (accessToken.value) {
      // Proactive refresh if token is about to expire
      if (isTokenExpired()) {
        const refreshed = await refreshAccessToken()
        if (!refreshed) {
          await logout(true)
          throw new Error('Session expired. Please login again.')
        }
      }
      headers['Authorization'] = `Bearer ${accessToken.value}`
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    // Handle 401 - try to refresh token (fallback if proactive check missed it)
    if (response.status === 401 && accessToken.value) {
      const refreshed = await refreshAccessToken()
      if (refreshed) {
        // Retry original request with new token
        return apiCall(url, options)
      } else {
        // Refresh failed, logout and redirect
        await logout(true)
        throw new Error('Session expired. Please login again.')
      }
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Unknown error' }))
      throw new Error(error.message || `HTTP ${response.status}`)
    }

    return response.json()
  }

  // Actions
  const refreshAccessToken = async (): Promise<boolean> => {
    if (refreshPromise.value) {
      return refreshPromise.value
    }

    if (!refreshToken.value) {
      return false
    }

    refreshPromise.value = (async () => {
      try {
        const response = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            refresh_token: refreshToken.value,
          }),
        })

        if (!response.ok) {
          return false
        }

        const data = await response.json()
        accessToken.value = data.access_token
        refreshToken.value = data.refresh_token
        setTokenExpiry()

        localStorage.setItem(STORAGE_ACCESS_TOKEN, data.access_token)
        localStorage.setItem(STORAGE_REFRESH_TOKEN, data.refresh_token)

        return true
      } catch (error) {
        return false
      } finally {
        refreshPromise.value = null
      }
    })()

    return refreshPromise.value
  }

  const login = async (email: string, password: string): Promise<void> => {
    isAuthenticating.value = true
    authError.value = null

    try {
      const data = await apiCall('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      accessToken.value = data.access_token
      refreshToken.value = data.refresh_token
      currentPlayer.value = {
        player_id: data.player_id,
        email,
        display_name: data.display_name,
        created_at: new Date().toISOString(),
      }

      setTokenExpiry()
      localStorage.setItem(STORAGE_ACCESS_TOKEN, data.access_token)
      localStorage.setItem(STORAGE_REFRESH_TOKEN, data.refresh_token)
      localStorage.setItem(STORAGE_PLAYER, JSON.stringify(currentPlayer.value))
    } catch (error) {
      authError.value = error instanceof Error ? error.message : 'Login failed'
      throw error
    } finally {
      isAuthenticating.value = false
    }
  }

  const register = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<void> => {
    isAuthenticating.value = true
    authError.value = null

    try {
      const data = await apiCall('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          display_name: displayName,
        }),
      })

      accessToken.value = data.access_token
      refreshToken.value = data.refresh_token
      currentPlayer.value = {
        player_id: data.player_id,
        email,
        display_name: data.display_name,
        created_at: new Date().toISOString(),
      }

      setTokenExpiry()
      localStorage.setItem(STORAGE_ACCESS_TOKEN, data.access_token)
      localStorage.setItem(STORAGE_REFRESH_TOKEN, data.refresh_token)
      localStorage.setItem(STORAGE_PLAYER, JSON.stringify(currentPlayer.value))
    } catch (error) {
      authError.value = error instanceof Error ? error.message : 'Registration failed'
      throw error
    } finally {
      isAuthenticating.value = false
    }
  }

  const logout = async (redirect = false): Promise<void> => {
    accessToken.value = null
    refreshToken.value = null
    currentPlayer.value = null
    authError.value = null

    localStorage.removeItem(STORAGE_ACCESS_TOKEN)
    localStorage.removeItem(STORAGE_REFRESH_TOKEN)
    localStorage.removeItem(STORAGE_PLAYER)
    localStorage.removeItem(STORAGE_TOKEN_EXPIRES)

    if (redirect) {
      try {
        const router = (await import('@/router')).default
        await router.push({ name: 'Home' })
      } catch (error) {
        console.error('Failed to redirect after logout:', error)
      }
    }
  }

  const initSession = async (): Promise<void> => {
    const storedAccessToken = localStorage.getItem(STORAGE_ACCESS_TOKEN)
    const storedRefreshToken = localStorage.getItem(STORAGE_REFRESH_TOKEN)
    const storedPlayer = localStorage.getItem(STORAGE_PLAYER)

    if (storedAccessToken && storedRefreshToken && storedPlayer) {
      accessToken.value = storedAccessToken
      refreshToken.value = storedRefreshToken
      try {
        currentPlayer.value = JSON.parse(storedPlayer)
      } catch (error) {
        // Invalid stored player data, clear session
        await logout()
      }
    }
  }

  return {
    // State
    currentPlayer,
    accessToken,
    refreshToken,
    isAuthenticating,
    authError,
    // Getters
    isAuthenticated,
    isLoggedIn,
    isTokenExpired,
    // Methods
    login,
    register,
    logout,
    initSession,
    refreshAccessToken,
    apiCall,
  }
})
