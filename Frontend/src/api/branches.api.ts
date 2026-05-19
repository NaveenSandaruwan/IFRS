import { apiRequest } from "./client"

export type BranchOption = {
    branchId: number
    oracleCode: string | null
    branchName: string | null
    lessee: string | null
    status: string | null
}

export async function getBranches() {
    return await apiRequest<BranchOption[]>("/branches")
}