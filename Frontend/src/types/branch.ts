export type BranchStatus = "Active" | "Inactive"
export type LeaseStatus = "Active" | "Historical"

export type BranchLease = {
    leaseNo: string
    lessor: string
    startDate: string
    endDate: string
    monthlyRent: string
    status: LeaseStatus
}

export type Branch = {
    id: string
    oracleCode: string
    name: string
    lessee: string
    status: BranchStatus
    paymentSummary: {
        totalMonthlyRent: string
        totalLeaseLiability: string
        rouAssetValue: string
        nextPaymentDue: string
    }
    leases: BranchLease[]
}

export type CreateBranchInput = {
    name: string
    oracleCode: string
    lessee: string
    region: string
    status: BranchStatus
}