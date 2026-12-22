import type { Metadata } from "next"
import type { ReactNode } from "react"
import localFont from "next/font/local"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { themeInitScript } from "@/lib/theme"
import "./globals.css"

const sourceSans = localFont({
  src: "../public/fonts/SourceSans3-Variable.ttf",
  weight: "200 900",
  display: "swap",
  variable: "--font-sans",
})

const sourceSerif = localFont({
  src: "../public/fonts/SourceSerif4-Variable.ttf",
  weight: "200 900",
  display: "swap",
  variable: "--font-serif",
})

export const metadata: Metadata = {
  title: "Blindspot",
  description:
    "Listing Rescue Arena and Lost-Pet Visibility Engine. A static demo with simulated payments.",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sourceSans.variable} ${sourceSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        {children}
        <SiteFooter />
      </body>
    </html>
  )
}
