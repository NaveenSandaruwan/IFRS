import { useEffect, useState } from "react"
import type { CreateBranchInput, UpdateBranchInput, Branch } from "@/types/branch"
import { getBranches, getBranchById, createBranch, updateBranch, deleteBranch } from "@/api/branches.api"

export function useBranches() {
    const [data, setData] = useState<Branch[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<unknown>(null)

    async function refresh() {
        setLoading(true)
        setError(null)
        try {
            const branches = await getBranches()
            setData(branches)
        } catch (err) {
            setError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function fetchBranch(id: number) {
        setLoading(true)
        setError(null)
        try {
            return await getBranchById(id)
        } catch (err) {
            setError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function addBranch(payload: CreateBranchInput) {
        setLoading(true)
        setError(null)
        try {
            const created = await createBranch(payload)
            setData((prev) => [...prev, created])
            return created
        } catch (err) {
            setError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function editBranch(id: number, payload: UpdateBranchInput) {
        setLoading(true)
        setError(null)
        try {
            const updated = (await updateBranch(id, payload))
            setData((prev) => prev.map((u) => (u.branchId === id ? updated : u)))
            return updated
        } catch (err) {
            setError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function removeBranch(id: number) {
        setLoading(true)
        setError(null)
        try {
            await deleteBranch(id)
            setData((prev) => prev.filter((u) => u.branchId !== id))
        } catch (err) {
            setError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        refresh()
    }, [])

    return {  data, loading, error, refresh, fetchBranch, addBranch, editBranch, removeBranch }
}