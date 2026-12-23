"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { ThemeToggle } from "@/components/theme-toggle"

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/arena", label: "Arena" },
  { href: "/flyer", label: "Flyer" },
  { href: "/credits", label: "Credits" },
  { href: "/privacy", label: "Privacy" },
] as const

function isCurrent(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/"
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function SiteHeader() {
  const pathname = usePathname()

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand">
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 32 32"
            className="brand-mark"
          >
            <rect width="32" height="32" rx="6" fill="currentColor" />
            <circle cx="16" cy="16" r="7" className="brand-dot" />
          </svg>
          <span>Blindspot</span>
        </Link>
        <nav aria-label="Primary">
          <ul className="nav-list">
            {NAV_ITEMS.map((item) => {
              const current = isCurrent(pathname, item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  )
}
