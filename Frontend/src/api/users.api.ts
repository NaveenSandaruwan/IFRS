import { apiRequest } from "./client"
import type { User, CreateUserInput } from "@/types/user"

export type BootstrapAdminInput = {
    fullName: string
    email: string
    password: string
    role: "Admin"
}

type UserCountResponse = { count: number }

export async function getUsers() {
    return await apiRequest<User[]>("/users")
}

export async function getUserCount() {
    const data = await apiRequest<UserCountResponse | number>("/users/count")
    return typeof data === "number" ? data : data.count
}

export async function createInitialAdmin(payload: BootstrapAdminInput) {
    return await apiRequest<unknown>("/users", {
        method: "POST",
        body: {
            username: payload.email,
            passwordHash: payload.password,
            fullName: payload.fullName,
            email: payload.email,
            role: payload.role,
        },
    })
}

export async function createUser(payload: CreateUserInput) {
    return await apiRequest<User>("/users", {
        method: "POST",
        body: payload
    })
}

export async function updateUser(id: string, payload: Partial<CreateUserInput>) {
    return await apiRequest<User>(`/users/${id}`, {
        method: "PUT",
        body: payload
    })
}

export async function deleteUser(id: string) {
    return await apiRequest(`/users/${id}`, {
        method: "DELETE"
    })
}