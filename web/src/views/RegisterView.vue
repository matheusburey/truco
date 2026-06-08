<script setup lang="ts">
import { RouterLink, useRouter } from 'vue-router'
import { useFormValidation, emailValidator, passwordValidator, displayNameValidator } from '@/composables/useFormValidation'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const { values, errors, touched, isValid, updateField, blurField, validateAll } =
  useFormValidation({
    email: emailValidator,
    password: passwordValidator,
    displayName: displayNameValidator,
  })

const handleSubmit = async () => {
  if (!validateAll()) return

  try {
    await authStore.register(values.email!, values.password!, values.displayName!)
    router.push({ name: 'Lobby' })
  } catch {
    // authStore.authError já contém a mensagem de erro
  }
}
</script>

<template>
  <div class="register-view">
    <div class="form-container">
      <header class="form-header">
        <h1>Create Account</h1>
        <p>Join thousands of Truco players</p>
      </header>

      <form @submit.prevent="handleSubmit" class="auth-form">
        <div class="form-group">
          <label for="display-name">Display Name</label>
          <input
            id="display-name"
            type="text"
            placeholder="Your nickname"
            :value="values.displayName"
            @input="updateField('displayName', ($event.target as HTMLInputElement).value)"
            @blur="blurField('displayName')"
            :class="{ 'input-error': touched.displayName && errors.displayName }"
          />
          <span v-if="touched.displayName && errors.displayName" class="error-message">
            {{ errors.displayName }}
          </span>
        </div>

        <div class="form-group">
          <label for="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="your@email.com"
            :value="values.email"
            @input="updateField('email', ($event.target as HTMLInputElement).value)"
            @blur="blurField('email')"
            :class="{ 'input-error': touched.email && errors.email }"
          />
          <span v-if="touched.email && errors.email" class="error-message">
            {{ errors.email }}
          </span>
        </div>

        <div class="form-group">
          <label for="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="At least 8 characters"
            :value="values.password"
            @input="updateField('password', ($event.target as HTMLInputElement).value)"
            @blur="blurField('password')"
            :class="{ 'input-error': touched.password && errors.password }"
          />
          <span v-if="touched.password && errors.password" class="error-message">
            {{ errors.password }}
          </span>
        </div>

        <span v-if="authStore.authError" class="error-message server-error">
          {{ authStore.authError }}
        </span>

        <button
          type="submit"
          class="submit-button"
          :disabled="authStore.isAuthenticating || (!isValid && Object.keys(touched).length > 0)"
        >
          <span v-if="authStore.isAuthenticating">Criando conta…</span>
          <span v-else>Create Account</span>
        </button>
      </form>

      <footer class="form-footer">
        <p>Already have an account? <RouterLink to="/login">Sign in</RouterLink></p>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.register-view {
  min-height: 100vh;
  background-color: #faf9f5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}

.form-container {
  background: #ffffff;
  border: 1px solid #e6dfd8;
  border-radius: 12px;
  padding: 48px;
  max-width: 400px;
  width: 100%;
  box-shadow: 0 1px 3px rgba(20, 20, 19, 0.08);
}

.form-header {
  text-align: center;
  margin-bottom: 32px;
}

.form-header h1 {
  font-family: 'Copernicus', 'Tiempos Headline', serif;
  font-size: 36px;
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: -0.5px;
  color: #141413;
  margin: 0 0 8px 0;
}

.form-header p {
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  color: #3d3d3a;
  margin: 0;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 24px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: #141413;
}

.form-group input {
  background-color: #faf9f5;
  border: 1px solid #e6dfd8;
  border-radius: 8px;
  padding: 10px 14px;
  height: 40px;
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  color: #141413;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.form-group input:focus {
  outline: none;
  border-color: #cc785c;
  box-shadow: 0 0 0 3px rgba(204, 120, 92, 0.15);
}

.form-group input.input-error {
  border-color: #c64545;
}

.form-group input.input-error:focus {
  box-shadow: 0 0 0 3px rgba(198, 69, 69, 0.15);
}

.error-message {
  font-family: 'Inter', sans-serif;
  font-size: 13px;
  color: #c64545;
}

.submit-button {
  background-color: #cc785c;
  color: #ffffff;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  font-weight: 500;
  padding: 12px 20px;
  height: 40px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: background-color 0.2s;
  margin-top: 8px;
}

.submit-button:hover:not(:disabled) {
  background-color: #a9583e;
}

.submit-button:disabled {
  background-color: #e6dfd8;
  color: #6c6a64;
  cursor: not-allowed;
}

.server-error {
  display: block;
  text-align: center;
  padding: 10px 14px;
  background-color: rgba(198, 69, 69, 0.08);
  border: 1px solid rgba(198, 69, 69, 0.3);
  border-radius: 8px;
}

.form-footer {
  text-align: center;
  font-family: 'Inter', sans-serif;
  font-size: 14px;
  color: #3d3d3a;
}

.form-footer a {
  color: #cc785c;
  text-decoration: none;
  font-weight: 500;
}

.form-footer a:hover {
  text-decoration: underline;
}

@media (max-width: 480px) {
  .form-container {
    padding: 32px 16px;
  }

  .form-header h1 {
    font-size: 28px;
  }
}
</style>
