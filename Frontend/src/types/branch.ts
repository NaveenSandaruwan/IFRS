import type { LeaseStatus } from "@/types/lease"

export type BranchStatus = "Active" | "Inactive"

export type BranchLease = {
    branchId: number
    leaseNo: string
    lessor: string
    startDate: string
    endDate: string
    leasePropertyAddress: string
    status: LeaseStatus
}

export type Branch = {
    branchId: number
    oracleCode: string
    branchName: string
    lessee: string
    status: BranchStatus
    createdAt?: string
    updatedAt?: string
    leases?: BranchLease[]
}

export type CreateBranchInput = {
    branchName: string
    oracleCode: string
    lessee: string
    status: BranchStatus
}

export type UpdateBranchInput = CreateBranchInput & {
    branchId: number
}

export type UpdateBranchResult = {
    message: string
    data: Branch
}

export type DeleteBranchResult = {
    message: string
}