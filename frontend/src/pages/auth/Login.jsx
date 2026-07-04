/**
 * Login page - email + password authentication.
 * 
 * Features:
 * - react-hook-form with Zod validation
 * - Password show/hide toggle
 * - Inline field errors (validation)
 * - Toast notifications for API errors
 * - Loading state on submit
 * - Role-based redirect (admin → /admin/dashboard, store_owner → /store/dashboard)
 * 
 * Error handling:
 * - 400: Invalid credentials → toast
 * - 403: Account disabled / password not set → toast with specific message
 * - 429: Rate limited → toast
 * - 500: Server error → generic toast
 */

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormField } from '@/components/auth/FormField'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { loginSchema } from '@/lib/validationSchemas'
import { useAuth } from '@/hooks/useAuth'

export const Login = () => {
  const [showPassword, setShowPassword] = useState(false)
  const { login, isLoggingIn } = useAuth()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched', // Validate on blur
    reValidateMode: 'onChange', // Re-validate on change after first blur
  })

  const onSubmit = async (data) => {
    try {
      await login(data)
      // Success handled by useAuth hook (redirect + toast)
    } catch (error) {
      console.error('Login error:', error)

      // Handle different error responses from backend
      const status = error.response?.status
      const message = error.response?.data?.message

      if (status === 400) {
        // Invalid credentials
        toast.error(message || 'Invalid email or password')
      } else if (status === 403) {
        // Account issues - backend returns specific messages
        if (message?.includes('password not set')) {
          toast.error('Please check your email for the invite link to set your password')
        } else if (message?.includes('disabled')) {
          toast.error('Your account has been disabled. Please contact your administrator')
        } else {
          toast.error(message || 'Access denied')
        }
      } else if (status === 429) {
        // Rate limited
        toast.error('Too many login attempts. Please try again later')
      } else {
        // Generic error
        toast.error('Something went wrong. Please try again')
      }
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to your account to continue"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Email Field */}
        <FormField
          label="Email"
          id="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email}
          register={register('email')}
          disabled={isLoggingIn}
        />

        {/* Password Field with Show/Hide Toggle */}
        <FormField
          label="Password"
          id="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="current-password"
          error={errors.password}
          register={register('password')}
          disabled={isLoggingIn}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
              disabled={isLoggingIn}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          }
        />

        {/* Submit Button */}
        <Button
          type="submit"
          className="w-full"
          disabled={isLoggingIn}
        >
          {isLoggingIn ? (
            <>
              <Spinner className="mr-2" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>
    </AuthLayout>
  )
}
