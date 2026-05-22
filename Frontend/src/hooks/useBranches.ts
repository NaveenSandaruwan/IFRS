import { useEffect, useState } from "react"
import type { CreateBranchInput, UpdateBranchInput, Branch } from "@/types/branch"
import { getBranches, createBranch, updateBranch, deleteBranch } from "@/api/branches.api"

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
        } finally {
            setLoading(false)
        }
    }

    async function addBranch(payload: CreateBranchInput) {
        const created = await createBranch(payload)
        setData((prev) => [...prev, created])
        return created
    }

    async function editBranch(id: number, payload: UpdateBranchInput) {
        const update_payload = {
            branchId: id,
            branchName: payload.branchName,
            oracleCode: payload.oracleCode,
            branchCode: payload.branchCode,
            lessee: payload.lessee,
            status: payload.status
        }
        const updated = (await updateBranch(id, update_payload)).data
        setData((prev) => prev.map((u) => (u.branchId === id ? updated : u)))
        return updated
    }

    async function removeBranch(id: number) {
        await deleteBranch(id)
        setData((prev) => prev.filter((u) => u.branchId !== id))
    }

    useEffect(() => {
        refresh()
    }, [])

    return {  data, loading, error, refresh, addBranch, editBranch, removeBranch }
}