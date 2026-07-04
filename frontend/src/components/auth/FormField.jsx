/**
 * FormField - reusable form field component with label and error display.
 * 
 * Integrates with react-hook-form for validation state.
 * Shows error message below input when validation fails.
 */

import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'

export const FormField = ({
  label,
  id,
  type = 'text',
  error,
  register,
  placeholder,
  autoComplete,
  disabled,
  rightElement,
}) => {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          className={error ? 'border-destructive focus-visible:ring-destructive' : ''}
          {...register}
        />
        {rightElement && (
          <div className="absolute right-0 top-0 h-full flex items-center pr-3">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p className="text-sm font-medium text-destructive">{error.message}</p>
      )}
    </div>
  )
}
