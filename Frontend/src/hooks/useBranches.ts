import { useEffect, useState } from "react"
import type { CreateBranchInput, UpdateBranchInput, Branch } from "@/types/branch"
import { getBranches, getBranchById, createBranch, updateBranch, deleteBranch } from "@/api/branches.api"


export function useBranches() {
    const [data, setData] = useState<Branch[]>([])
    const [loading, setLoading] = useState(false)
    const [mutationError, setMutationError] = useState<unknown>(null)
    const [fetchError, setFetchError] = useState<unknown>(null)

    async function refresh() {
        setLoading(true)
        setMutationError(null)
        setFetchError(null)
        try {
            const branches = await getBranches()
            setData(branches)
        } catch (err) {
            setFetchError(err)
            throw err
        } finally {
            // Intentional delay: TODO
            await new Promise((resolve) => setTimeout(resolve, 5000))
            setLoading(false)
        }
    }

    async function fetchBranch(id: number) {
        setLoading(true)
        setMutationError(null)
        setFetchError(null)
        try {
            return await getBranchById(id)
        } catch (err) {
            setFetchError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function addBranch(payload: CreateBranchInput) {
        setLoading(true)
        setMutationError(null)
        setFetchError(null)
        try {
            const created = await createBranch(payload)
            setData((prev) => [...prev, created])
            return created
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function editBranch(id: number, payload: UpdateBranchInput) {
        setLoading(true)
        setMutationError(null)
        try {
            const updated = (await updateBranch(id, payload))
            setData((prev) => prev.map((u) => (u.branchId === id ? updated : u)))
            return updated
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    async function removeBranch(id: number) {
        setLoading(true)
        setMutationError(null)
        try {
            await deleteBranch(id)
            setData((prev) => prev.filter((u) => u.branchId !== id))
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        refresh()
    }, [])

    return {  
        data, 
        loading, 
        mutationError, 
        fetchError, 
        refresh, 
        fetchBranch, 
        addBranch, 
        editBranch, 
        removeBranch 
    }
}