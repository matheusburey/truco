<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLobbyStore } from '@/stores/lobby'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const lobbyStore = useLobbyStore()
const authStore = useAuthStore()

const showCreateModal = ref(false)
const showJoinModal = ref(false)
const selectedMode = ref<'1v1' | '2v2'>('1v1')
const joinCode = ref('')
const joinError = ref<string | null>(null)

const handleCreateRoom = async () => {
  try {
    await lobbyStore.createRoom(selectedMode.value)
    showCreateModal.value = false
    router.push({ name: 'Room', params: { code: lobbyStore.currentRoom!.room_code } })
  } catch (error) {
    // Error is handled by the store
  }
}

const handleJoinRoom = async () => {
  joinError.value = null
  try {
    await lobbyStore.joinRoom(joinCode.value.toUpperCase())
    showJoinModal.value = false
    router.push({ name: 'Room', params: { code: joinCode.value.toUpperCase() } })
  } catch (error) {
    joinError.value = lobbyStore.error || (error instanceof Error ? error.message : 'Failed to join room')
  }
}

const handleLogout = () => {
  authStore.logout()
  router.push('/')
}
</script>

<template>
  <div class="lobby-container">
    <!-- Header -->
    <div class="lobby-header">
      <div class="header-content">
        <h1 class="header-title">Truco Paulista</h1>
        <p class="header-subtitle">Play with friends or join the game</p>
      </div>
      <div class="header-actions">
        <span class="player-name">{{ authStore.currentPlayer?.display_name }}</span>
        <button class="btn-logout" @click="handleLogout">Logout</button>
      </div>
    </div>

    <!-- Main Content -->
    <div class="lobby-content">
      <div class="cta-container">
        <!-- Create Room CTA -->
        <div class="cta-card">
          <div class="cta-icon">🎮</div>
          <h2 class="cta-title">Create Room</h2>
          <p class="cta-description">Start a new game with friends using a room code</p>
          <button
            class="btn-primary"
            @click="showCreateModal = true"
            :disabled="lobbyStore.isCreatingRoom"
          >
            {{ lobbyStore.isCreatingRoom ? 'Creating...' : 'Create Room' }}
          </button>
        </div>

        <!-- Join Room CTA -->
        <div class="cta-card">
          <div class="cta-icon">🔗</div>
          <h2 class="cta-title">Join Room</h2>
          <p class="cta-description">Join an existing game using a room code</p>
          <button
            class="btn-primary"
            @click="showJoinModal = true"
            :disabled="lobbyStore.isJoiningRoom"
          >
            {{ lobbyStore.isJoiningRoom ? 'Joining...' : 'Join Room' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Create Room Modal -->
    <div v-if="showCreateModal" class="modal-overlay" @click.self="showCreateModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h2 class="modal-title">Create Room</h2>
          <button class="btn-close" @click="showCreateModal = false">×</button>
        </div>

        <div class="modal-body">
          <div class="mode-selector">
            <label class="mode-option">
              <input
                type="radio"
                v-model="selectedMode"
                value="1v1"
                :disabled="lobbyStore.isCreatingRoom"
              />
              <span class="mode-label">1v1 (2 players)</span>
            </label>
            <label class="mode-option">
              <input
                type="radio"
                v-model="selectedMode"
                value="2v2"
                :disabled="lobbyStore.isCreatingRoom"
              />
              <span class="mode-label">2v2 (4 players)</span>
            </label>
          </div>

          <div v-if="lobbyStore.error" class="error-message">
            {{ lobbyStore.error }}
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="btn-secondary"
            @click="showCreateModal = false"
            :disabled="lobbyStore.isCreatingRoom"
          >
            Cancel
          </button>
          <button
            class="btn-primary"
            @click="handleCreateRoom"
            :disabled="lobbyStore.isCreatingRoom"
          >
            {{ lobbyStore.isCreatingRoom ? 'Creating...' : 'Create' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Join Room Modal -->
    <div v-if="showJoinModal" class="modal-overlay" @click.self="showJoinModal = false">
      <div class="modal-content">
        <div class="modal-header">
          <h2 class="modal-title">Join Room</h2>
          <button class="btn-close" @click="showJoinModal = false">×</button>
        </div>

        <div class="modal-body">
          <div class="form-group">
            <label for="room-code" class="form-label">Room Code</label>
            <input
              id="room-code"
              v-model="joinCode"
              type="text"
              class="form-input"
              placeholder="Enter the 6-character room code"
              maxlength="6"
              :disabled="lobbyStore.isJoiningRoom"
              @keyup.enter="handleJoinRoom"
            />
            <p class="form-hint">Ask your friend for the room code</p>
          </div>

          <div v-if="joinError" class="error-message">
            {{ joinError }}
          </div>
        </div>

        <div class="modal-footer">
          <button
            class="btn-secondary"
            @click="showJoinModal = false"
            :disabled="lobbyStore.isJoiningRoom"
          >
            Cancel
          </button>
          <button
            class="btn-primary"
            @click="handleJoinRoom"
            :disabled="!joinCode || lobbyStore.isJoiningRoom"
          >
            {{ lobbyStore.isJoiningRoom ? 'Joining...' : 'Join' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lobby-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #faf9f5;
  color: #141413;
}

.lobby-header {
  background-color: #ffffff;
  border-bottom: 1px solid #e6dfd8;
  padding: 24px 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-content {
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

.header-subtitle {
  font-size: 14px;
  color: #6c6a64;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 16px;
}

.player-name {
  font-size: 14px;
  color: #3d3d3a;
}

.btn-logout {
  padding: 8px 16px;
  background-color: #faf9f5;
  color: #141413;
  border: 1px solid #e6dfd8;
  border-radius: 8px;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-logout:hover {
  background-color: #f5f0e8;
}

.lobby-content {
  flex: 1;
  padding: 64px 32px;
  display: flex;
  justify-content: center;
  align-items: center;
}

.cta-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px;
  max-width: 800px;
  width: 100%;
}

.cta-card {
  background-color: #ffffff;
  border: 1px solid #e6dfd8;
  border-radius: 12px;
  padding: 32px;
  text-align: center;
  transition: all 0.2s;
}

.cta-card:hover {
  box-shadow: 0 1px 3px rgba(20, 20, 19, 0.08);
}

.cta-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.cta-title {
  font-size: 22px;
  font-weight: 500;
  margin: 0 0 12px 0;
  font-family: 'StyreneB', 'Inter', sans-serif;
}

.cta-description {
  font-size: 14px;
  color: #3d3d3a;
  margin: 0 0 24px 0;
  line-height: 1.55;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(20, 20, 19, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
}

.modal-content {
  background-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(20, 20, 19, 0.15);
  max-width: 400px;
  width: 90%;
  overflow: hidden;
}

.modal-header {
  padding: 24px;
  border-bottom: 1px solid #e6dfd8;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.modal-title {
  font-size: 18px;
  font-weight: 500;
  margin: 0;
  font-family: 'StyreneB', 'Inter', sans-serif;
}

.btn-close {
  background: none;
  border: none;
  font-size: 28px;
  cursor: pointer;
  color: #6c6a64;
  padding: 0;
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  color: #141413;
}

.modal-body {
  padding: 24px;
}

.mode-selector {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.mode-option {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 12px;
  background-color: #f5f0e8;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.mode-option:hover {
  background-color: #ebe6df;
}

.mode-option input[type='radio'] {
  cursor: pointer;
}

.mode-label {
  font-size: 14px;
  color: #141413;
}

.form-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  color: #141413;
}

.form-input {
  width: 100%;
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid #e6dfd8;
  border-radius: 8px;
  background-color: #faf9f5;
  color: #141413;
  box-sizing: border-box;
  font-family: inherit;
  text-transform: uppercase;
  letter-spacing: 2px;
}

.form-input:focus {
  outline: none;
  border-color: #cc785c;
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.15);
}

.form-input:disabled {
  background-color: #e6dfd8;
  color: #6c6a64;
}

.form-hint {
  font-size: 12px;
  color: #8e8b82;
  margin-top: 8px;
  margin-bottom: 0;
}

.error-message {
  padding: 12px;
  background-color: #c64545;
  color: #ffffff;
  border-radius: 8px;
  font-size: 14px;
  margin-bottom: 16px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid #e6dfd8;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* Button Styles */
.btn-primary,
.btn-secondary {
  padding: 12px 20px;
  height: 40px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
  font-family: inherit;
}

.btn-primary {
  background-color: #cc785c;
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background-color: #a9583e;
}

.btn-primary:disabled {
  background-color: #e6dfd8;
  color: #6c6a64;
  cursor: not-allowed;
}

.btn-secondary {
  background-color: #faf9f5;
  color: #141413;
  border: 1px solid #e6dfd8;
}

.btn-secondary:hover:not(:disabled) {
  background-color: #f5f0e8;
}

.btn-secondary:disabled {
  background-color: #e6dfd8;
  color: #6c6a64;
  cursor: not-allowed;
}

/* Responsive */
@media (max-width: 768px) {
  .cta-container {
    grid-template-columns: 1fr;
  }

  .lobby-header {
    flex-direction: column;
    gap: 16px;
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }

  .header-content {
    width: 100%;
  }

  .lobby-content {
    padding: 32px 16px;
  }

  .cta-card {
    padding: 24px;
  }
}
</style>
