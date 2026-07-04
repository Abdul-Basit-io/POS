/**
 * ThemeProvider - manages light/dark mode using next-themes.
 * 
 * Features:
 * - Respects system preference by default
 * - Automatically updates when OS theme changes
 * - Persists theme choice to localStorage
 * - Provides useTheme hook for theme toggling
 * - Supports 'light', 'dark', and 'system' modes
 */

import { ThemeProvider as NextThemesProvider } from 'next-themes'

export function ThemeProvider({ children, ...props }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  )
}

// Re-export useTheme from next-themes for convenience
export { useTheme } from 'next-themes'
