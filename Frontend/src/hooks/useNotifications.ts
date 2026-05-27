import { useCallback, useEffect, useMemo, useState } from "react"

import {
  getNotifications,
  getUnreadNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/api/notifications.api"
import type { NotificationItem } from "@/types/notification"

export type NotificationFilter = "all" | "unread" | "expiry"

export function parseNotificationTimestamp(value: string) {
  const hasTimezoneDesignator = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(value)
  return new Date(hasTimezoneDesignator ? value : `${value}Z`)
}

function categorize(type: string): Exclude<NotificationFilter, "all" | "unread"> | "other" {
  const normalized = type.toLowerCase().replaceAll("_", "").replaceAll(" ", "")

  if (normalized.includes("expiry") || normalized.includes("renewal")) {
    return "expiry"
  }

  return "other"
}

export function useNotifications() {
  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [mutating, setMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [all, unread] = await Promise.all([
        getNotifications({ pageNumber: 1, pageSize: 100 }),
        getUnreadNotifications({ pageNumber: 1, pageSize: 100 }),
      ])

      const sorted = [...all.items].sort(
        (a, b) =>
          parseNotificationTimestamp(b.createdAt).getTime() -
          parseNotificationTimestamp(a.createdAt).getTime(),
      )

      setAllNotifications(sorted)
      setUnreadCount(unread.totalCount)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications")
    } finally {
      setLoading(false)
    }
  }, [])

  const markAsRead = useCallback(async (id: number) => {
    setMutating(true)

    try {
      const updated = await markNotificationAsRead(id)

      setAllNotifications((current) =>
        current.map((item) => (item.id === id ? updated : item)),
      )

      setUnreadCount((count) => Math.max(count - 1, 0))
      return updated
    } finally {
      setMutating(false)
    }
  }, [])

  const markAllRead = useCallback(async () => {
    setMutating(true)

    try {
      const result = await markAllNotificationsAsRead()
      setAllNotifications((current) => current.map((item) => ({ ...item, isRead: true })))
      setUnreadCount(0)
      return result
    } finally {
      setMutating(false)
    }
  }, [])

  const counts = useMemo(() => {
    let expiry = 0

    for (const item of allNotifications) {
      const group = categorize(item.type)
      if (group === "expiry") expiry += 1
    }

    return {
      all: allNotifications.length,
      unread: unreadCount,
      expiry,
    }
  }, [allNotifications, unreadCount])

  useEffect(() => {
    refresh()
  }, [refresh])

  // lightweight polling to pick up newly created notifications
  useEffect(() => {
    let mounted = true
    const id = setInterval(async () => {
      try {
        const unread = await getUnreadNotifications({ pageNumber: 1, pageSize: 50 })
        if (!mounted) return
        setUnreadCount(unread.totalCount)

        // merge any new unread notifications into the list
        const newItems = unread.items.filter((u) => !allNotifications.some((a) => a.id === u.id))
        if (newItems.length > 0) {
          setAllNotifications((current) => {
            const merged = [...newItems, ...current]
            // keep list size reasonable
            return merged.slice(0, 200)
          })
        }
      } catch {
        // ignore polling errors
      }
    }, 5000)

    return () => {
      mounted = false
      clearInterval(id)
    }
  }, [allNotifications])

  return {
    allNotifications,
    unreadCount,
    counts,
    loading,
    mutating,
    error,
    refresh,
    markAsRead,
    markAllRead,
    categorize,
  }
}
