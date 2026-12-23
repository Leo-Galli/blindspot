"use client"

import { useEffect, useRef } from "react"

type TaglineRevealProps = {
  lines: string[]
}

export function TaglineReveal({ lines }: TaglineRevealProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) {
      return
    }

    const words = Array.from(root.querySelectorAll<HTMLElement>("[data-word]"))
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    if (reduceMotion) {
      words.forEach((word) => word.classList.add("is-on"))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-on")
            observer.unobserve(entry.target)
          }
        })
      },
      { rootMargin: "0px 0px -28% 0px", threshold: 0.6 },
    )

    words.forEach((word) => observer.observe(word))
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={rootRef} className="tagline-reveal" aria-label="Core benefit">
      {lines.map((line) => (
        <p key={line} className="heading-3">
          {line.split(" ").map((word, index) => (
            <span key={`${line}-${index}`} data-word className="tagline-word">
              {word}{" "}
            </span>
          ))}
        </p>
      ))}
    </section>
  )
}
