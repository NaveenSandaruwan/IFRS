import { apiRequest } from "./client"
import type { User } from "@/types/user"

export type LoginInput = { 
    email: string 
    password: string 
}

export type LoginResponse = { 
    accesstoken: string 
    user: User 
}

export function login(payload: LoginInput) {
    return apiRequest<LoginResponse>("/auth/login", {
        method: "POST",
        body: payload
    })
}
