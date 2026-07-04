/**
 * PasswordStrengthChecklist - real-time visual feedback for password requirements.
 * 
 * Shows a checklist (✅ met / ⬜ not met) that updates live as the user types.
 * Used exclusively on the SetPassword screen where password rules are complex
 * and users benefit from immediate, multi-condition feedback.
 * 
 * Requirements match backend validation exactly:
 * - At least 8 characters
 * - One uppercase letter
 * - One lowercase letter
 * - One number
 */

import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { passwordRequirements } from '@/lib/validationSchemas'

export const PasswordStrengthChecklist = ({ password }) => {
  return (
    <div className="space-y-2 mt-3 p-3 bg-muted/50 rounded-md border border-border">
      <p className="text-sm font-medium text-muted-foreground mb-2">
        Password must contain:
      </p>
      <ul className="space-y-1.5">
        {passwordRequirements.map((requirement) => {
          const isMet = requirement.test(password || '')
          
          return (
            <li
              key={requirement.id}
              className={cn(
                'flex items-center gap-2 text-sm transition-colors',
                isMet ? 'text-success' : 'text-muted-foreground'
              )}
            >
              <span
                className={cn(
                  'flex items-center justify-center w-4 h-4 rounded-sm transition-all',
                  isMet
                    ? 'bg-success'
                    : 'bg-muted border border-border'
                )}
              >
                {isMet ? (
                  <Check className="h-3 w-3 text-success-foreground" strokeWidth={3} />
                ) : (
                  <X className="h-3 w-3 text-muted-foreground/50" strokeWidth={2} />
                )}
              </span>
              <span className={cn(isMet && 'font-medium')}>
                {requirement.label}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
