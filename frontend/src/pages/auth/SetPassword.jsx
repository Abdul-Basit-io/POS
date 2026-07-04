/**
 * SetPassword page - invite token flow for new users.
 * 
 * Features:
 * - Reads token from URL query parameter (?token=...)
 * - Shows error state immediately if token is missing
 * - Real-time password strength checklist (live as user types)
 * - Password + Confirm Password fields
 * - Validation: 8+ chars, uppercase, lowercase, number
 * - Success: SweetAlert2 modal → redirect to /login
 * - Error: Full-page error state for invalid/expired tokens
 * 
 * Flow:
 * 1. User clicks invite link from email → lands here with token in URL
 * 2. Sets password (requirements shown live)
 * 3. On success: "Password set! You can now log in" modal → /login
 * 4. On token error: Dead-end error page (not just a toast)
 */

import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from 'react-hot-toast'
import Swal from 'sweetalert2'
import withReactContent from 'sweetalert2-react-content'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormField } from '@/components/auth/FormField'
import { PasswordStrengthChecklist } from '@/components/auth/PasswordStrengthChecklist'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { setPasswordSchema } from '@/lib/validationSchemas'
import { useAuth } from '@/hooks/useAuth'

const MySwal = withReactContent(Swal)

export const SetPassword = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const { setPassword, isSettingPassword } = useAuth()

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(setPasswordSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  // Watch password field for real-time checklist
  const passwordValue = watch('password', '')

  // If no token in URL, show error state immediately
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-destructive/10 p-3">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
            </div>
            <CardTitle className="text-2xl">Invalid Invite Link</CardTitle>
            <CardDescription>
              This link is missing required information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              The invite link you followed is incomplete or malformed. Please check your email for the correct link, or contact your administrator for a new invitation.
            </p>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate('/login')}
            >
              Go to Login
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const onSubmit = async (data) => {
    try {
      await setPassword({ token, password: data.password })

      // Success - show modal then redirect
      await MySwal.fire({
        title: 'Password Set Successfully!',
        html: (
          <div className="text-center">
            <div className="flex justify-center mb-3">
              <CheckCircle2 className="h-12 w-12 text-green-600" />
            </div>
            <p className="text-muted-foreground">
              Your password has been set. You can now log in to your account.
            </p>
          </div>
        ),
        icon: 'success',
        confirmButtonText: 'Go to Login',
        confirmButtonColor: 'hsl(221.2 83.2% 53.3%)',
        allowOutsideClick: false,
      })

      // Redirect to login
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Set password error:', error)

      const status = error.response?.status
      const message = error.response?.data?.message

      // 400/401 = invalid or expired token - show as full error state
      if (status === 400 || status === 401) {
        await MySwal.fire({
          title: 'Invalid or Expired Link',
          html: (
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <AlertCircle className="h-12 w-12 text-destructive" />
              </div>
              <p className="text-muted-foreground">
                {message || 'This invite link is invalid or has expired. Please contact your administrator for a new invitation.'}
              </p>
            </div>
          ),
          icon: 'error',
          confirmButtonText: 'Go to Login',
          confirmButtonColor: 'hsl(221.2 83.2% 53.3%)',
        })

        navigate('/login', { replace: true })
      } else {
        // Other errors - show toast
        toast.error(message || 'Failed to set password. Please try again.')
      }
    }
  }

  return (
    <AuthLayout
      title="Set Your Password"
      description="Create a secure password for your account"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Password Field with Show/Hide Toggle */}
        <div>
          <FormField
            label="New Password"
            id="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="••••••••"
            autoComplete="new-password"
            error={errors.password}
            register={register('password')}
            disabled={isSettingPassword}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                disabled={isSettingPassword}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            }
          />

          {/* Real-time password strength checklist */}
          <PasswordStrengthChecklist password={passwordValue} />
        </div>

        {/* Confirm Password Field with Show/Hide Toggle */}
        <FormField
          label="Confirm Password"
          id="confirmPassword"
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="••••••••"
          autoComplete="new-password"
          error={errors.confirmPassword}
          register={register('confirmPassword')}
          disabled={isSettingPassword}
          rightElement={
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              tabIndex={-1}
              disabled={isSettingPassword}
            >
              {showConfirmPassword ? (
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
          disabled={isSettingPassword}
        >
          {isSettingPassword ? (
            <>
              <Spinner className="mr-2" />
              Setting password...
            </>
          ) : (
            'Set Password'
          )}
        </Button>
      </form>

      {/* Footer - Back to Login */}
      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="text-sm text-muted-foreground hover:text-primary transition-colors"
          disabled={isSettingPassword}
        >
          Back to Login
        </button>
      </div>
    </AuthLayout>
  )
}
