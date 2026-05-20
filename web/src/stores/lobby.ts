import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'

export interface RoomPlayer {
  seat: number
  player_id: string
  display_name: string
}

export interface Room {
  room_code: string
  join_url: string
  mode: '1v1' | '2v2'
  host_id: string
  players: RoomPlayer[]
}

export const useLobbyStore = defineStore('lobby', () => {
  const authStore = useAuthStore()

  // State
  const currentRoom = ref<Room | null>(null)
  const isCreatingRoom = ref(false)
  const isJoiningRoom = ref(false)
  const error = ref<string | null>(null)
  const pollingInterval = ref<number | null>(null)

  // Getters
  const isHost = computed(() => {
    if (!currentRoom.value || !authStore.currentPlayer) return false
    return currentRoom.value.host_id === authStore.currentPlayer.player_id
  })

  const roomFull = computed(() => {
    if (!currentRoom.value) return false
    const maxPlayers = currentRoom.value.mode === '1v1' ? 2 : 4
    return currentRoom.value.players.length >= maxPlayers
  })

  // Actions
  const createRoom = async (mode: '1v1' | '2v2'): Promise<void> => {
    isCreatingRoom.value = true
    error.value = null

    try {
      const response = await authStore.apiCall('/api/rooms', {
        method: 'POST',
        body: JSON.stringify({ mode }),
      })

      currentRoom.value = {
        room_code: response.room_code,
        join_url: response.join_url,
        mode,
        host_id: authStore.currentPlayer!.player_id,
        players: [
          {
            seat: 0,
            player_id: authStore.currentPlayer!.player_id,
            display_name: authStore.currentPlayer!.display_name,
          },
        ],
      }

      // Start polling for player updates
      startPolling()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create room'
      throw err
    } finally {
      isCreatingRoom.value = false
    }
  }

  const joinRoom = async (code: string): Promise<void> => {
    isJoiningRoom.value = true
    error.value = null

    try {
      const response = await authStore.apiCall(`/api/rooms/${code}/join`, {
        method: 'POST',
      })

      currentRoom.value = {
        room_code: response.room_code,
        join_url: response.join_url,
        mode: response.mode,
        host_id: response.host_id || '', // Will be set from response
        players: response.players || [],
      }

      // Start polling for player updates
      startPolling()
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to join room'
      throw err
    } finally {
      isJoiningRoom.value = false
    }
  }

  const startGame = async (): Promise<void> => {
    if (!currentRoom.value) return

    try {
      await authStore.apiCall(`/api/rooms/${currentRoom.value.room_code}/start`, {
        method: 'POST',
      })
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to start game'
      throw err
    }
  }

  const startPolling = (): void => {
    if (pollingInterval.value !== null) return

    pollingInterval.value = window.setInterval(async () => {
      if (!currentRoom.value) {
        stopPolling()
        return
      }

      try {
        const response = await authStore.apiCall(`/api/rooms/${currentRoom.value.room_code}/join`, {
          method: 'POST',
        })

        if (currentRoom.value) {
          currentRoom.value.players = response.players || []
        }
      } catch (err) {
        // Polling errors are not critical, but we could log them
        console.error('Polling error:', err)
      }
    }, 2000) // Poll every 2 seconds
  }

  const stopPolling = (): void => {
    if (pollingInterval.value !== null) {
      clearInterval(pollingInterval.value)
      pollingInterval.value = null
    }
  }

  const clearRoom = (): void => {
    currentRoom.value = null
    stopPolling()
    error.value = null
  }

  return {
    // State
    currentRoom,
    isCreatingRoom,
    isJoiningRoom,
    error,
    // Getters
    isHost,
    roomFull,
    // Actions
    createRoom,
    joinRoom,
    startGame,
    startPolling,
    stopPolling,
    clearRoom,
  }
})
