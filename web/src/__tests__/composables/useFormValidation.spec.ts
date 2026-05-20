import { describe, it, expect } from 'vitest'
import {
  useFormValidation,
  emailValidator,
  passwordValidator,
  displayNameValidator,
} from '@/composables/useFormValidation'

describe('Form Validation Composable', () => {
  describe('emailValidator', () => {
    it('should require email', () => {
      const error = emailValidator('')
      expect(error).toBe('Email is required')
    })

    it('should validate email format', () => {
      const error = emailValidator('invalid-email')
      expect(error).toBe('Please enter a valid email')
    })

    it('should accept valid email', () => {
      const error = emailValidator('test@example.com')
      expect(error).toBeNull()
    })

    it('should accept email with multiple domains', () => {
      const error = emailValidator('user@subdomain.example.com')
      expect(error).toBeNull()
    })
  })

  describe('passwordValidator', () => {
    it('should require password', () => {
      const error = passwordValidator('')
      expect(error).toBe('Password is required')
    })

    it('should enforce minimum length of 8 characters', () => {
      const error = passwordValidator('short')
      expect(error).toBe('Password must be at least 8 characters')
    })

    it('should accept password with 8 characters', () => {
      const error = passwordValidator('12345678')
      expect(error).toBeNull()
    })

    it('should accept longer passwords', () => {
      const error = passwordValidator('this-is-a-secure-password')
      expect(error).toBeNull()
    })
  })

  describe('displayNameValidator', () => {
    it('should require display name', () => {
      const error = displayNameValidator('')
      expect(error).toBe('Display name is required')
    })

    it('should enforce maximum length of 50 characters', () => {
      const longName = 'a'.repeat(51)
      const error = displayNameValidator(longName)
      expect(error).toBe('Display name must be 50 characters or less')
    })

    it('should accept name with 50 characters', () => {
      const name = 'a'.repeat(50)
      const error = displayNameValidator(name)
      expect(error).toBeNull()
    })

    it('should accept valid display names', () => {
      expect(displayNameValidator('John')).toBeNull()
      expect(displayNameValidator('João Silva')).toBeNull()
      expect(displayNameValidator('Player123')).toBeNull()
    })
  })

  describe('useFormValidation hook', () => {
    it('should initialize with empty values', () => {
      const rules = {
        email: emailValidator,
        password: passwordValidator,
      }
      const form = useFormValidation(rules)

      expect(form.values.email).toBe('')
      expect(form.values.password).toBe('')
    })

    it('should update field values', () => {
      const rules = {
        email: emailValidator,
      }
      const form = useFormValidation(rules)

      form.updateField('email', 'test@example.com')
      expect(form.values.email).toBe('test@example.com')
    })

    it('should validate on blur', () => {
      const rules = {
        email: emailValidator,
      }
      const form = useFormValidation(rules)

      form.updateField('email', 'invalid')
      form.blurField('email')

      expect(form.errors.email).toBeTruthy()
      expect(form.touched.email).toBe(true)
    })

    it('should validate all fields', () => {
      const rules = {
        email: emailValidator,
        password: passwordValidator,
      }
      const form = useFormValidation(rules)

      form.updateField('email', 'test@example.com')
      form.updateField('password', 'password123')
      const isValid = form.validateAll()

      expect(isValid).toBe(true)
      expect(form.touched.email).toBe(true)
      expect(form.touched.password).toBe(true)
    })

    it('should report invalid form', () => {
      const rules = {
        email: emailValidator,
        password: passwordValidator,
      }
      const form = useFormValidation(rules)

      form.updateField('email', 'invalid')
      form.updateField('password', '123')
      const isValid = form.validateAll()

      expect(isValid).toBe(false)
    })
  })
})
