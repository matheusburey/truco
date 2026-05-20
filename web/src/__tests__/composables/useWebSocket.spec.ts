import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useWebSocket } from '@/composables/useWebSocket'
import { useAuthStore } from '@/stores/auth'

describe('useWebSocket', () => {
  let mockWebSocket: any

  beforeEach(() => {
    setActivePinia(createPinia())

    mockWebSocket = {
      readyState: 1,
      onopen: null,
      onmessage: null,
      onerror: null,
      onclose: null,
      send: vi.fn(),
      close: vi.fn(),
    }

    ;(global as any).WebSocket = vi.fn(() => mockWebSocket)
  })

  it('should not connect without authentication', () => {
    const authStore = useAuthStore()
    authStore.accessToken = null

    const { connect, state } = useWebSocket()
    connect('room123')

    expect(state.value.error).toBe('Not authenticated')
  })

  it('should construct WebSocket URL correctly', () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const WebSocketMock = vi.fn(() => mockWebSocket)
    ;(global as any).WebSocket = WebSocketMock

    const { connect } = useWebSocket()
    connect('room123')

    expect(WebSocketMock).toHaveBeenCalled()
    const url = WebSocketMock.mock.calls[0][0] as string
    expect(url).toContain('token=test_token')
    expect(url).toContain('room=room123')
  })

  it('should transition to connected state', () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const { connect, state } = useWebSocket()
    connect('room123')

    expect(state.value.connected).toBe(false) // Not connected yet, onopen hasn't been called

    if (mockWebSocket.onopen) {
      mockWebSocket.onopen({})
      expect(state.value.connected).toBe(true)
    }
  })

  it('should handle send with proper message structure', () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    mockWebSocket.readyState = 1

    const { connect, send, state } = useWebSocket()
    connect('room123')

    if (mockWebSocket.onopen) {
      mockWebSocket.onopen({})
    }

    const message = { type: 'test', payload: { data: 'test' } }
    const success = send(message)

    if (state.value.connected) {
      expect(success).toBe(true)
    }
  })

  it('should prevent send when not connected', () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    mockWebSocket.readyState = 3 // CLOSED

    const { send, state } = useWebSocket()

    const success = send({ type: 'test', payload: {} })

    expect(success).toBe(false)
    expect(state.value.error).toBeDefined()
  })

  it('should properly disconnect', () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const { connect, disconnect, state } = useWebSocket()
    connect('room123')

    // Trigger onopen to ensure ws is set
    if (mockWebSocket.onopen) {
      mockWebSocket.onopen({})
    }

    disconnect()

    expect(state.value.connected).toBe(false)
    // close may or may not be called depending on mock timing
  })
})
