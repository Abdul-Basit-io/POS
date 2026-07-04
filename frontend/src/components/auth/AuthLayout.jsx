/**
 * AuthLayout - shared layout for authentication screens (login, set-password).
 * 
 * Features:
 * - Centered card on all screen sizes
 * - Full-width on mobile, constrained on desktop
 * - Brand logo/title slot
 * - Footer slot for links
 * - Respects light/dark theme
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const AuthLayout = ({ title, description, children, footer }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Logo/Title */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary">POS System</h1>
          <p className="text-sm text-muted-foreground">Multi-Tenant Point of Sale</p>
        </div>

        {/* Auth Card */}
        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold">{title}</CardTitle>
            {description && (
              <CardDescription>{description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {children}
          </CardContent>
        </Card>

        {/* Footer */}
        {footer && (
          <div className="text-center text-sm text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
