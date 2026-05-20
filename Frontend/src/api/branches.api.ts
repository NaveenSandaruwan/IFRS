import { apiRequest } from "./client"
import type { Branch, CreateBranchInput, UpdateBranchInput, UpdateBranchResult } from "@/types/branch"


export async function getBranches() {
    return await apiRequest<Branch[]>("/branches")
}

export async function getBranchById(id: number) {
    return await apiRequest<Branch>(`/branches/${id}`)
}

export async function createBranch(payload: CreateBranchInput) {
    return await apiRequest<Branch>("/branches", {
        method: "POST",
        body: payload
    })
}

export async function updateBranch(id: number, payload: UpdateBranchInput) {
    return await apiRequest<UpdateBranchResult>(`/branches/${id}`, {
        method: "PUT",
        body: payload
    })
}

export async function deleteBranch(id: number) {
    return await apiRequest(`/branches/${id}`, {
        method: "DELETE"
    })
}
