import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthStore } from '@/stores/auth'

// Mock localStorage
const mockLocalStorage = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => Object.keys(store)[index] || null,
  }
})()

vi.stubGlobal('localStorage', mockLocalStorage)

// Mock fetch
global.fetch = vi.fn()

// Mock router
vi.mock('@/router', () => ({
  default: {
    push: vi.fn().mockResolvedValue(undefined),
  },
}))

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockLocalStorage.clear()
    vi.clearAllMocks()
  })

  afterEach(() => {
    mockLocalStorage.clear()
  })

  describe('login', () => {
    it('should call API and store tokens on successful login', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')

      expect(global.fetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'john@example.com',
          password: 'password123',
        }),
      })

      expect(store.accessToken).toBe('access_token_123')
      expect(store.refreshToken).toBe('refresh_token_123')
      expect(store.currentPlayer?.player_id).toBe('player123')
      expect(store.currentPlayer?.display_name).toBe('John Doe')
      expect(store.isAuthenticated).toBe(true)
    })

    it('should persist tokens in localStorage after login', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')

      expect(localStorage.getItem('auth_access_token')).toBe('access_token_123')
      expect(localStorage.getItem('auth_refresh_token')).toBe('refresh_token_123')
      const storedPlayer = localStorage.getItem('auth_player')
      expect(storedPlayer).toBeTruthy()
      const player = JSON.parse(storedPlayer!)
      expect(player.player_id).toBe('player123')
    })

    it('should set isAuthenticating flag', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve(
                  new Response(JSON.stringify(mockResponse), { status: 200 })
                ),
              10
            )
          })
      )

      const loginPromise = store.login('john@example.com', 'password123')
      expect(store.isAuthenticating).toBe(true)
      await loginPromise
      expect(store.isAuthenticating).toBe(false)
    })

    it('should set authError on failed login', async () => {
      const store = useAuthStore()
      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(
          JSON.stringify({ message: 'Invalid credentials' }),
          { status: 401 }
        )
      )

      try {
        await store.login('john@example.com', 'wrongpassword')
      } catch (error) {
        // Expected
      }

      expect(store.authError).toBeTruthy()
      expect(store.accessToken).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })
  })

  describe('register', () => {
    it('should call API and store tokens on successful registration', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.register('john@example.com', 'password123', 'John Doe')

      expect(global.fetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: 'john@example.com',
          password: 'password123',
          display_name: 'John Doe',
        }),
      })

      expect(store.accessToken).toBe('access_token_123')
      expect(store.refreshToken).toBe('refresh_token_123')
      expect(store.currentPlayer?.display_name).toBe('John Doe')
      expect(store.isAuthenticated).toBe(true)
    })

    it('should persist tokens in localStorage after registration', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'Jane Smith',
        access_token: 'access_token_456',
        refresh_token: 'refresh_token_456',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.register('jane@example.com', 'password456', 'Jane Smith')

      expect(localStorage.getItem('auth_access_token')).toBe('access_token_456')
      expect(localStorage.getItem('auth_refresh_token')).toBe('refresh_token_456')
    })
  })

  describe('logout', () => {
    it('should clear all auth state', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')
      expect(store.isAuthenticated).toBe(true)

      await store.logout()

      expect(store.accessToken).toBeNull()
      expect(store.refreshToken).toBeNull()
      expect(store.currentPlayer).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })

    it('should clear tokens from localStorage', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')
      expect(localStorage.getItem('auth_access_token')).toBeTruthy()

      await store.logout()

      expect(localStorage.getItem('auth_access_token')).toBeNull()
      expect(localStorage.getItem('auth_refresh_token')).toBeNull()
      expect(localStorage.getItem('auth_player')).toBeNull()
    })

    it('should attempt redirection when requested', async () => {
      const store = useAuthStore()
      await store.logout(true)

      const router = (await import('@/router')).default
      expect(router.push).toHaveBeenCalledWith({ name: 'Home' })
    })
  })

  describe('initSession', () => {
    it('should load tokens from localStorage on initialization', async () => {
      const store = useAuthStore()
      const player = {
        player_id: 'player123',
        email: 'john@example.com',
        display_name: 'John Doe',
        created_at: '2025-01-01T00:00:00Z',
      }

      localStorage.setItem('auth_access_token', 'access_token_123')
      localStorage.setItem('auth_refresh_token', 'refresh_token_123')
      localStorage.setItem('auth_player', JSON.stringify(player))

      await store.initSession()

      expect(store.accessToken).toBe('access_token_123')
      expect(store.refreshToken).toBe('refresh_token_123')
      expect(store.currentPlayer).toEqual(player)
      expect(store.isAuthenticated).toBe(true)
    })

    it('should handle missing tokens gracefully', async () => {
      const store = useAuthStore()
      await store.initSession()

      expect(store.accessToken).toBeNull()
      expect(store.refreshToken).toBeNull()
      expect(store.currentPlayer).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })

    it('should logout on invalid stored player data', async () => {
      const store = useAuthStore()
      localStorage.setItem('auth_access_token', 'access_token_123')
      localStorage.setItem('auth_refresh_token', 'refresh_token_123')
      localStorage.setItem('auth_player', 'invalid json')

      await store.initSession()

      expect(store.accessToken).toBeNull()
      expect(store.refreshToken).toBeNull()
      expect(store.currentPlayer).toBeNull()
    })
  })

  describe('token refresh', () => {
    it('should refresh access token using refresh token', async () => {
      const store = useAuthStore()
      store.accessToken = 'old_access_token'
      store.refreshToken = 'refresh_token_123'

      const mockResponse = {
        access_token: 'new_access_token',
        refresh_token: 'new_refresh_token',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      const result = await store.refreshAccessToken()

      expect(result).toBe(true)
      expect(store.accessToken).toBe('new_access_token')
      expect(store.refreshToken).toBe('new_refresh_token')
      expect(global.fetch).toHaveBeenCalledWith('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refresh_token: 'refresh_token_123',
        }),
      })
    })

    it('should persist refreshed tokens in localStorage', async () => {
      const store = useAuthStore()
      store.accessToken = 'old_access_token'
      store.refreshToken = 'refresh_token_123'

      const mockResponse = {
        access_token: 'new_access_token',
        refresh_token: 'new_refresh_token',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.refreshAccessToken()

      expect(localStorage.getItem('auth_access_token')).toBe('new_access_token')
      expect(localStorage.getItem('auth_refresh_token')).toBe('new_refresh_token')
    })

    it('should return false on refresh failure', async () => {
      const store = useAuthStore()
      store.refreshToken = 'invalid_refresh_token'

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Invalid token' }), {
          status: 401,
        })
      )

      const result = await store.refreshAccessToken()

      expect(result).toBe(false)
    })

    it('should return false when no refresh token', async () => {
      const store = useAuthStore()
      store.refreshToken = null

      const result = await store.refreshAccessToken()

      expect(result).toBe(false)
      expect(global.fetch).not.toHaveBeenCalled()
    })
  })

  describe('apiCall with 401 handling', () => {
    it('should add Authorization header to requests', async () => {
      const store = useAuthStore()
      store.accessToken = 'access_token_123'

      const mockResponse = { data: 'test' }
      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.apiCall('/api/test')

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer access_token_123',
          }),
        })
      )
    })

    it('should refresh token on 401 response', async () => {
      const store = useAuthStore()
      store.accessToken = 'old_token'
      store.refreshToken = 'refresh_token'

      const refreshResponse = {
        access_token: 'new_token',
        refresh_token: 'new_refresh_token',
      }
      const apiResponse = { data: 'success' }

      // First call returns 401, then refresh succeeds, then retry succeeds
      vi.mocked(global.fetch)
        .mockResolvedValueOnce(
          new Response(JSON.stringify({}), { status: 401 })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify(refreshResponse), { status: 200 })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify(apiResponse), { status: 200 })
        )

      const result = await store.apiCall('/api/test')

      expect(result).toEqual(apiResponse)
      expect(store.accessToken).toBe('new_token')
    })

    it('should logout on failed token refresh after 401', async () => {
      const store = useAuthStore()
      store.accessToken = 'old_token'
      store.refreshToken = 'invalid_refresh'
      store.currentPlayer = {
        player_id: 'player123',
        email: 'test@example.com',
        display_name: 'Test',
        created_at: '2025-01-01T00:00:00Z',
      }

      // First call returns 401, then refresh fails
      vi.mocked(global.fetch)
        .mockResolvedValueOnce(
          new Response(JSON.stringify({}), { status: 401 })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ message: 'Invalid token' }), {
            status: 401,
          })
        )

      try {
        await store.apiCall('/api/test')
      } catch (error) {
        expect(error).toBeTruthy()
      }

      expect(store.accessToken).toBeNull()
      expect(store.currentPlayer).toBeNull()
      expect(store.isAuthenticated).toBe(false)
    })
  })

  describe('getters', () => {
    it('isLoggedIn should return true when authenticated', async () => {
      const store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')

      expect(store.isLoggedIn).toBe(true)
      expect(store.isAuthenticated).toBe(true)
    })

    it('isLoggedIn should return false when not authenticated', () => {
      const store = useAuthStore()

      expect(store.isLoggedIn).toBe(false)
      expect(store.isAuthenticated).toBe(false)
    })
  })

  describe('session persistence', () => {
    it('should survive page reload', async () => {
      // First "page load"
      let store = useAuthStore()
      const mockResponse = {
        player_id: 'player123',
        display_name: 'John Doe',
        access_token: 'access_token_123',
        refresh_token: 'refresh_token_123',
      }

      vi.mocked(global.fetch).mockResolvedValueOnce(
        new Response(JSON.stringify(mockResponse), { status: 200 })
      )

      await store.login('john@example.com', 'password123')
      expect(store.isAuthenticated).toBe(true)

      // Simulate page reload - new pinia instance, same localStorage
      setActivePinia(createPinia())
      store = useAuthStore()
      expect(store.isAuthenticated).toBe(false) // Not initialized yet

      await store.initSession()
      expect(store.isAuthenticated).toBe(true) // Loaded from localStorage
      expect(store.currentPlayer?.player_id).toBe('player123')
    })
  })
})
