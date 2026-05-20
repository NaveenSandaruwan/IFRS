import { useCallback, useEffect, useState } from "react"

import {
    createLessor,
    deleteLessor,
    getLessorById,
    getLessors,
    updateLessor,
} from "@/api/lessors.api"
import type { CreateLessorInput, Lessor, UpdateLessorInput } from "@/types/lessor"

export function useLessors() {
    const [data, setData] = useState<Lessor[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<unknown>(null)

    const refresh = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const lessors = await getLessors()
            setData(lessors)
        } catch (err) {
            setError(err)
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchLessor = useCallback(async (id: number) => {
        return await getLessorById(id)
    }, [])

    const addLessor = useCallback(async (payload: CreateLessorInput) => {
        const created = await createLessor(payload)
        setData((current) => [created, ...current])
        return created
    }, [])

    const editLessor = useCallback(async (id: number, payload: UpdateLessorInput) => {
        const updated = await updateLessor(id, payload)
        setData((current) => current.map((lessor) => (lessor.lessorId === id ? updated : lessor)))
        return updated
    }, [])

    const removeLessor = useCallback(async (id: number) => {
        await deleteLessor(id)
        setData((current) => current.filter((lessor) => lessor.lessorId !== id))
    }, [])

    useEffect(() => {
        refresh()
    }, [refresh])

    return {
        data,
        loading,
        error,
        refresh,
        fetchLessor,
        addLessor,
        editLessor,
        removeLessor,
    }
}