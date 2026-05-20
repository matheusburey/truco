import { ref, reactive, computed } from 'vue'

interface ValidationRules {
  [key: string]: (value: string) => string | null
}

export function useFormValidation(rules: ValidationRules) {
  const values = reactive<Record<string, string>>({})
  const errors = reactive<Record<string, string>>({})
  const touched = reactive<Record<string, boolean>>({})

  Object.keys(rules).forEach((field) => {
    values[field] = ''
    errors[field] = ''
    touched[field] = false
  })

  const isValid = computed(() => {
    return Object.values(errors).every((error) => error === '')
  })

  const updateField = (field: string, value: string) => {
    values[field] = value
    if (touched[field]) {
      validateField(field)
    }
  }

  const validateField = (field: string) => {
    if (field in rules) {
      if (!rules[field] || !values[field]) return
      const error = rules[field](values[field])
      errors[field] = error || ''
    }
  }

  const blurField = (field: string) => {
    touched[field] = true
    validateField(field)
  }

  const validateAll = () => {
    Object.keys(rules).forEach((field) => {
      touched[field] = true
      validateField(field)
    })
    return isValid.value
  }

  return {
    values,
    errors,
    touched,
    isValid,
    updateField,
    blurField,
    validateAll,
  }
}

export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const emailValidator = (email: string): string | null => {
  if (!email) return 'Email is required'
  if (!emailRegex.test(email)) return 'Please enter a valid email'
  return null
}

export const passwordValidator = (password: string): string | null => {
  if (!password) return 'Password is required'
  if (password.length < 8) return 'Password must be at least 8 characters'
  return null
}

export const displayNameValidator = (name: string): string | null => {
  if (!name) return 'Display name is required'
  if (name.length < 1) return 'Display name is required'
  if (name.length > 50) return 'Display name must be 50 characters or less'
  return null
}
