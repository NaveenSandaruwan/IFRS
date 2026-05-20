import { useCallback, useEffect, useState } from "react"

import { createLease, deleteLease, getLeaseById, getLeases, updateLease } from "@/api/leases.api"
import type { CreateLeaseInput, Lease, UpdateLeaseInput } from "@/types/lease"

export function useLeases() {
    const [data, setData] = useState<Lease[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<unknown>(null)

    const refresh = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const leases = await getLeases()
            setData(leases)
        } catch (err) {
            setError(err)
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchLease = useCallback(async (id: number) => {
        return await getLeaseById(id)
    }, [])

    const addLease = useCallback(async (payload: CreateLeaseInput) => {
        const created = await createLease(payload)
        setData((current) => [created, ...current])
        return created
    }, [])

    const editLease = useCallback(async (id: number, payload: UpdateLeaseInput) => {
        const updated = await updateLease(id, payload)
        setData((current) => current.map((lease) => (lease.leaseId === id ? updated : lease)))
        return updated
    }, [])

    const removeLease = useCallback(async (id: number) => {
        await deleteLease(id)
        setData((current) => current.filter((lease) => lease.leaseId !== id))
    }, [])

    useEffect(() => {
        refresh()
    }, [refresh])

    return {
        data,
        loading,
        error,
        refresh,
        fetchLease,
        addLease,
        editLease,
        removeLease,
    }
}