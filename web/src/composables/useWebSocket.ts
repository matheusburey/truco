import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'

export interface WebSocketMessage {
  type: string
  payload?: any
}

export interface WebSocketState {
  connected: boolean
  reconnecting: boolean
  error: string | null
  reconnectAttempt: number
}

const WS_RECONNECT_DELAY = 1000 // 1 second
const WS_MAX_RECONNECT_ATTEMPTS = 60 // 60 seconds total
const WS_TIMEOUT = 5000 // 5 seconds to establish connection

export function useWebSocket() {
  const authStore = useAuthStore()
  const ws = ref<WebSocket | null>(null)
  const isClosing = ref(false)
  const state = ref<WebSocketState>({
    connected: false,
    reconnecting: false,
    error: null,
    reconnectAttempt: 0,
  })

  const messageHandlers = ref<Map<string, (payload: any) => void>>(new Map())
  let reconnectTimeout: ReturnType<typeof setTimeout> | null = null
  let connectionTimeout: ReturnType<typeof setTimeout> | null = null

  const connect = (roomCode: string) => {
    if (!authStore.accessToken) {
      state.value.error = 'Not authenticated'
      return
    }

    // Prevent multiple connections
    if (ws.value && (ws.value.readyState === WebSocket.OPEN || ws.value.readyState === WebSocket.CONNECTING)) {
      return
    }

    // Clean up any existing stale connection
    if (ws.value) {
      isClosing.value = true
      ws.value.onopen = null
      ws.value.onmessage = null
      ws.value.onerror = null
      ws.value.onclose = null
      ws.value.close()
      ws.value = null
    }

    isClosing.value = false
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const url = `${protocol}//${host}/ws?token=${authStore.accessToken}&room=${roomCode}`

    try {
      ws.value = new WebSocket(url)

      connectionTimeout = setTimeout(() => {
        if (ws.value?.readyState === WebSocket.CONNECTING) {
          isClosing.value = true
          ws.value?.close()
          state.value.error = 'Connection timeout'
        }
      }, WS_TIMEOUT)

      ws.value.onopen = () => {
        if (connectionTimeout) clearTimeout(connectionTimeout)
        state.value.connected = true
        state.value.reconnecting = false
        state.value.error = null
        state.value.reconnectAttempt = 0
      }

      ws.value.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data)
          const handler = messageHandlers.value.get(message.type)
          if (handler) {
            handler(message.payload)
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error)
        }
      }

      ws.value.onerror = (event) => {
        console.error('WebSocket error:', event)
        state.value.error = 'Connection error'
      }

      ws.value.onclose = () => {
        if (connectionTimeout) clearTimeout(connectionTimeout)
        state.value.connected = false
        
        // Only reconnect if not intentionally closing
        if (!isClosing.value) {
          attemptReconnect(roomCode)
        }
      }
    } catch (error) {
      state.value.error = error instanceof Error ? error.message : 'Failed to connect'
    }
  }

  const attemptReconnect = (roomCode: string) => {
    if (state.value.reconnectAttempt >= WS_MAX_RECONNECT_ATTEMPTS) {
      state.value.error = 'Reconnection failed: maximum attempts exceeded'
      return
    }

    state.value.reconnecting = true
    state.value.reconnectAttempt++

    reconnectTimeout = setTimeout(() => {
      connect(roomCode)
    }, WS_RECONNECT_DELAY)
  }

  const send = (message: WebSocketMessage) => {
    if (!ws.value || ws.value.readyState !== WebSocket.OPEN) {
      state.value.error = 'WebSocket not connected'
      return false
    }

    try {
      ws.value.send(JSON.stringify(message))
      return true
    } catch (error) {
      state.value.error = error instanceof Error ? error.message : 'Failed to send message'
      return false
    }
  }

  const on = (type: string, handler: (payload: any) => void) => {
    messageHandlers.value.set(type, handler)
  }

  const off = (type: string) => {
    messageHandlers.value.delete(type)
  }

  const disconnect = () => {
    isClosing.value = true
    if (reconnectTimeout) clearTimeout(reconnectTimeout)
    if (connectionTimeout) clearTimeout(connectionTimeout)
    if (ws.value) {
      ws.value.close()
      ws.value = null
    }
    state.value.connected = false
    state.value.reconnecting = false
  }

  try {
    onUnmounted(() => {
      disconnect()
    })
  } catch (error) {
    console.error('Failed to disconnect WebSocket:', error)
    // Component context not available (e.g., in tests)
    // Cleanup will be handled manually when disconnect() is called
  }

  return {
    connect,
    disconnect,
    send,
    on,
    off,
    state,
    ws,
  }
}
