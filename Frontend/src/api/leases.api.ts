import { apiRequest } from "./client"

import type { CreateLeaseInput, Lease, UpdateLeaseInput } from "@/types/lease"

type UpdateLeaseResponse = {
    message: string
    data: Lease
}

export async function getLeases() {
    return await apiRequest<Lease[]>("/leases")
}

export async function getLeaseById(id: number) {
    return await apiRequest<Lease>(`/leases/${id}`)
}

export async function createLease(payload: CreateLeaseInput) {
    return await apiRequest<Lease>("/leases", {
        method: "POST",
        body: payload,
    })
}

export async function updateLease(id: number, payload: UpdateLeaseInput) {
    const response = await apiRequest<UpdateLeaseResponse>(`/leases/${id}`, {
        method: "PUT",
        body: payload,
    })

    return response.data
}

export async function deleteLease(id: number) {
    return await apiRequest(`/leases/${id}`, {
        method: "DELETE",
    })
}

export async function getLeasePaymentCashflows(id: number) {
    return await apiRequest<any>(`/leases/${id}/payment-cashflows`)
}