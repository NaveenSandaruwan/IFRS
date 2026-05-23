import { useEffect, useState } from "react"
import type { CreateBranchInput, UpdateBranchInput, Branch } from "@/types/branch"
import { getBranches, getBranchById, createBranch, updateBranch, deleteBranch } from "@/api/branches.api"


export function useBranches() {
    const [data, setData] = useState<Branch[]>([])
    const [fetchListLoading, setFetchListLoading] = useState(false)
    const [fetchBranchLoading, setFetchBranchLoading] = useState(false)
    const [mutationLoading, setMutationLoading] = useState(false)
    
    const [mutationError, setMutationError] = useState<unknown>(null)
    const [fetchError, setFetchError] = useState<unknown>(null)
    const [fetchBranchError, setFetchBranchError] = useState<unknown>(null)

    async function refresh() {
        setFetchListLoading(true)
        resetErrors()
        setFetchError(null)
        try {
            const branches = await getBranches()
            setData(branches)
        } catch (err) {
            setFetchError(err)
            throw err
        } finally {
            // Intentional delay: TODO
            await new Promise((resolve) => setTimeout(resolve, 1000))
            setFetchListLoading(false)
        }
    }

    async function fetchBranch(id: number) {
        setFetchBranchLoading(true)
        resetErrors()
        try {
            return await getBranchById(id)
        } catch (err) {
            setFetchBranchError(err)
            throw err
        } finally {
            // Intentional delay: TODO
            await new Promise((resolve) => setTimeout(resolve, 5000))
            setFetchBranchLoading(false)
        }
    }

    async function addBranch(payload: CreateBranchInput) {
        setMutationLoading(true)
        resetErrors()
        try {
            const created = await createBranch(payload)
            setData((prev) => [...prev, created])
            return created
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setMutationLoading(false)
        }
    }

    async function editBranch(id: number, payload: UpdateBranchInput) {
        setMutationLoading(true)
        resetErrors()
        try {
            const updated = (await updateBranch(id, payload))
            setData((prev) => prev.map((u) => (u.branchId === id ? updated : u)))
            return updated
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setMutationLoading(false)
        }
    }

    async function removeBranch(id: number) {
        setMutationLoading(true)
        resetErrors()
        try {
            await deleteBranch(id)
            setData((prev) => prev.filter((u) => u.branchId !== id))
        } catch (err) {
            setMutationError(err)
            throw err
        } finally {
            setMutationLoading(false)
        }
    }

    useEffect(() => {
        refresh()
    }, [])

    function resetErrors() {
        setMutationError(null)
        setFetchBranchError(null)
    }

    return {  
        data, 
        fetchListLoading,
        fetchBranchLoading,
        mutationLoading,
        mutationError, 
        fetchError,
        fetchBranchError, 
        refresh, 
        fetchBranch, 
        addBranch, 
        editBranch, 
        removeBranch,
        resetErrors
    }
}