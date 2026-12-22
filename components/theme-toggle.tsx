"use client"

import { THEME_STORAGE_KEY, type ThemeName } from "@/lib/theme"

function applyTheme(theme: ThemeName) {
  document.documentElement.setAttribute("data-theme", theme)
  document.documentElement.style.colorScheme = theme
  localStorage.setItem(THEME_STORAGE_KEY, theme)
}

export function ThemeToggle() {
  const handleClick = () => {
    const current = document.documentElement.getAttribute("data-theme")
    const nextTheme: ThemeName = current === "dark" ? "light" : "dark"
    applyTheme(nextTheme)
  }

  return (
    <button
      id="theme-toggle"
      type="button"
      className="theme-toggle"
      onClick={handleClick}
    >
      <span className="theme-when-light">Dark theme</span>
      <span className="theme-when-dark">Light theme</span>
    </button>
  )
}
