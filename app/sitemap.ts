import type { MetadataRoute } from "next"
import { rankedProfiles } from "@/lib/demo-catalog"
import { SITE_URL } from "@/lib/site"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    { path: "/", priority: 1.0 },
    { path: "/arena/", priority: 0.9 },
    { path: "/flyer/", priority: 0.9 },
    { path: "/credits/", priority: 0.5 },
    { path: "/privacy/", priority: 0.5 },
  ]

  const missionRoutes = rankedProfiles().map((profile) => ({
    path: `/arena/mission/${profile.demo_id}/`,
    priority: 0.6,
  }))

  return [...staticRoutes, ...missionRoutes].map((route) => ({
    url: `${SITE_URL}${route.path}`,
    changeFrequency: "weekly" as const,
    priority: route.priority,
  }))
}
