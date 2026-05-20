<script setup lang="ts">
import { onMounted, onUnmounted, ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useLobbyStore } from '@/stores/lobby'

const router = useRouter()
const route = useRoute()
const lobbyStore = useLobbyStore()

const copySuccess = ref<'code' | 'link' | null>(null)

// Fetch room data when component mounts
onMounted(async () => {
  const code = route.params.code as string
  if (!code) {
    router.push('/lobby')
    return
  }

  // If room is already loaded, skip
  if (lobbyStore.currentRoom && lobbyStore.currentRoom.room_code === code) {
    return
  }

  // Otherwise, we should have joined the room already
  // If not, redirect back to lobby
  if (!lobbyStore.currentRoom) {
    router.push('/lobby')
  }
})

onUnmounted(() => {
  // Keep polling until user leaves the room explicitly
})

const handleCopyCode = async () => {
  if (!lobbyStore.currentRoom) return

  try {
    await navigator.clipboard.writeText(lobbyStore.currentRoom.room_code)
    copySuccess.value = 'code'
    setTimeout(() => {
      copySuccess.value = null
    }, 2000)
  } catch (error) {
    console.error('Failed to copy code:', error)
  }
}

const handleCopyLink = async () => {
  if (!lobbyStore.currentRoom) return

  try {
    await navigator.clipboard.writeText(lobbyStore.currentRoom.join_url)
    copySuccess.value = 'link'
    setTimeout(() => {
      copySuccess.value = null
    }, 2000)
  } catch (error) {
    console.error('Failed to copy link:', error)
  }
}

const handleStartGame = async () => {
  try {
    await lobbyStore.startGame()
    // Navigation to GameView will be handled by task_16
    router.push('/game')
  } catch (error) {
    console.error('Failed to start game:', error)
  }
}

const handleLeaveRoom = () => {
  lobbyStore.clearRoom()
  router.push('/lobby')
}

const getPlayerSeatLabel = (seat: number): string => {
  const labels = ['Seat 1', 'Seat 2', 'Seat 3', 'Seat 4']
  return labels[seat] || `Seat ${seat + 1}`
}

const maxPlayers = computed(() => {
  return lobbyStore.currentRoom?.mode === '1v1' ? 2 : 4
})

const emptySeats = computed(() => {
  if (!lobbyStore.currentRoom) return 0
  return Math.max(0, (maxPlayers.value || 2) - (lobbyStore.currentRoom.players.length || 0))
})
</script>

<template>
  <div class="room-container" v-if="lobbyStore.currentRoom">
    <!-- Header -->
    <div class="room-header">
      <div class="header-back">
        <button class="btn-back" @click="handleLeaveRoom">← Leave</button>
      </div>
      <div class="header-title-group">
        <h1 class="header-title">{{ lobbyStore.currentRoom.mode.toUpperCase() }} Room</h1>
        <p class="header-mode">{{ lobbyStore.currentRoom.mode === '1v1' ? '2 players' : '4 players' }}</p>
      </div>
    </div>

    <!-- Main Content -->
    <div class="room-content">
      <!-- Room Code Section -->
      <div class="room-code-section">
        <div class="code-display">
          <div class="code-label">Room Code</div>
          <div class="code-value">{{ lobbyStore.currentRoom.room_code }}</div>
          <button
            class="btn-copy"
            @click="handleCopyCode"
            :class="{ 'copy-success': copySuccess === 'code' }"
          >
            {{ copySuccess === 'code' ? '✓ Copied!' : 'Copy Code' }}
          </button>
        </div>

        <div class="code-display">
          <div class="code-label">Share Link</div>
          <div class="code-value-small">{{ lobbyStore.currentRoom.join_url }}</div>
          <button
            class="btn-copy"
            @click="handleCopyLink"
            :class="{ 'copy-success': copySuccess === 'link' }"
          >
            {{ copySuccess === 'link' ? '✓ Copied!' : 'Copy Link' }}
          </button>
        </div>
      </div>

      <!-- Players Section -->
      <div class="players-section">
        <h2 class="section-title">Players</h2>
        <div class="players-grid">
          <div
            v-for="(player, index) in lobbyStore.currentRoom.players"
            :key="player.player_id"
            class="player-card"
          >
            <div class="player-seat">{{ getPlayerSeatLabel(player.seat) }}</div>
            <div class="player-name">{{ player.display_name }}</div>
            <div v-if="lobbyStore.isHost && player.player_id === lobbyStore.currentRoom.host_id" class="player-badge">
              Host
            </div>
          </div>

          <!-- Empty Seat Placeholders -->
          <div
            v-for="n in emptySeats"
            :key="`empty-${n}`"
            class="player-card player-empty"
          >
            <div class="player-seat">Seat {{ lobbyStore.currentRoom.players.length + n }}</div>
            <div class="player-name-empty">Waiting...</div>
          </div>
        </div>
      </div>

      <!-- Error Message -->
      <div v-if="lobbyStore.error" class="error-section">
        <div class="error-message">{{ lobbyStore.error }}</div>
      </div>

      <!-- Action Section -->
      <div class="action-section">
        <div v-if="lobbyStore.isHost" class="host-actions">
          <p class="action-hint">You are the host. Click "Start Game" when everyone is ready.</p>
          <button
            class="btn-primary btn-large"
            @click="handleStartGame"
            :disabled="lobbyStore.currentRoom.players.length < (maxPlayers || 2)"
          >
            {{ lobbyStore.currentRoom.players.length < (maxPlayers || 2)
              ? `Waiting for ${emptySeats} more player${emptySeats !== 1 ? 's' : ''}...`
              : 'Start Game' }}
          </button>
        </div>
        <div v-else class="guest-actions">
          <p class="action-hint">Waiting for the host to start the game...</p>
          <div class="loading-spinner"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Loading fallback -->
  <div v-else class="room-loading">
    <p>Loading room...</p>
  </div>
</template>

<style scoped>
.room-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #faf9f5;
  color: #141413;
}

.room-header {
  background-color: #ffffff;
  border-bottom: 1px solid #e6dfd8;
  padding: 24px 32px;
  display: flex;
  align-items: center;
  gap: 24px;
}

.header-back {
  flex-shrink: 0;
}

.btn-back {
  padding: 8px 16px;
  background-color: #faf9f5;
  color: #141413;
  border: 1px solid #e6dfd8;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-back:hover {
  background-color: #f5f0e8;
}

.header-title-group {
  flex: 1;
}

.header-title {
  font-size: 28px;
  font-weight: 400;
  margin: 0;
  margin-bottom: 4px;
  font-family: 'Copernicus', 'Tiempos Headline', serif;
  letter-spacing: -0.5px;
}

.header-mode {
  font-size: 14px;
  color: #6c6a64;
  margin: 0;
}

.room-content {
  flex: 1;
  padding: 32px;
  max-width: 900px;
  margin: 0 auto;
  width: 100%;
}

/* Room Code Section */
.room-code-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 48px;
}

.code-display {
  background-color: #ffffff;
  border: 1px solid #e6dfd8;
  border-radius: 12px;
  padding: 24px;
  text-align: center;
}

.code-label {
  font-size: 12px;
  font-weight: 500;
  color: #6c6a64;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 8px;
}

.code-value {
  font-size: 36px;
  font-weight: 600;
  font-family: 'JetBrains Mono', monospace;
  letter-spacing: 4px;
  color: #141413;
  margin-bottom: 16px;
  word-break: break-all;
}

.code-value-small {
  font-size: 12px;
  font-weight: 400;
  font-family: 'JetBrains Mono', monospace;
  color: #3d3d3a;
  margin-bottom: 16px;
  word-break: break-all;
  background-color: #f5f0e8;
  padding: 12px;
  border-radius: 8px;
}

.btn-copy {
  padding: 10px 16px;
  background-color: #cc785c;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  width: 100%;
}

.btn-copy:hover {
  background-color: #a9583e;
}

.btn-copy.copy-success {
  background-color: #5db872;
}

/* Players Section */
.section-title {
  font-size: 18px;
  font-weight: 500;
  margin: 0 0 16px 0;
  color: #141413;
  font-family: 'StyreneB', 'Inter', sans-serif;
}

.players-section {
  margin-bottom: 48px;
}

.players-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
}

.player-card {
  background-color: #ffffff;
  border: 2px solid #cc785c;
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  position: relative;
}

.player-card.player-empty {
  border: 2px dashed #e6dfd8;
  background-color: #f5f0e8;
  color: #8e8b82;
}

.player-seat {
  font-size: 12px;
  font-weight: 500;
  color: #6c6a64;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

.player-name {
  font-size: 16px;
  font-weight: 500;
  color: #141413;
  margin-bottom: 8px;
  word-break: break-word;
}

.player-name-empty {
  font-size: 14px;
  color: #8e8b82;
}

.player-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  background-color: #cc785c;
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 4px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Error Section */
.error-section {
  margin-bottom: 24px;
}

.error-message {
  padding: 16px;
  background-color: #c64545;
  color: #ffffff;
  border-radius: 8px;
  font-size: 14px;
}

/* Action Section */
.action-section {
  background-color: #ffffff;
  border: 1px solid #e6dfd8;
  border-radius: 12px;
  padding: 24px;
  text-align: center;
}

.host-actions,
.guest-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.action-hint {
  font-size: 14px;
  color: #3d3d3a;
  margin: 0;
}

.btn-primary {
  padding: 12px 20px;
  background-color: #cc785c;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}

.btn-primary:hover:not(:disabled) {
  background-color: #a9583e;
}

.btn-primary:disabled {
  background-color: #e6dfd8;
  color: #6c6a64;
  cursor: not-allowed;
}

.btn-primary.btn-large {
  padding: 16px 32px;
  font-size: 16px;
  height: 48px;
  min-width: 200px;
}

/* Loading spinner */
.loading-spinner {
  width: 24px;
  height: 24px;
  border: 3px solid #e6dfd8;
  border-top-color: #cc785c;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.room-loading {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #faf9f5;
  font-size: 16px;
  color: #3d3d3a;
}

/* Responsive */
@media (max-width: 768px) {
  .room-content {
    padding: 16px;
  }

  .room-code-section {
    grid-template-columns: 1fr;
  }

  .code-value {
    font-size: 24px;
  }

  .players-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .btn-primary.btn-large {
    width: 100%;
  }

  .room-header {
    flex-direction: column;
    align-items: flex-start;
  }
}

@media (max-width: 480px) {
  .header-title {
    font-size: 20px;
  }

  .code-value {
    font-size: 20px;
  }

  .players-grid {
    grid-template-columns: 1fr;
  }
}
</style>
