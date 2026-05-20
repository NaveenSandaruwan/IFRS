export const USER_ROLES = ["admin", "user"] as const
export type UserRole = typeof USER_ROLES[number]

export type User = {
    userId: number
    fullName: string
    email: string
    role: UserRole
    createdAt?: string
}

export type CreateUserInput = {
    fullName: string
    email: string
    role: UserRole
    password: string
}

export type UpdateUserInput = {
    userId: number
    fullName: string
    email: string
    role: UserRole
}

export type UpdateUserResult = {
    message: string
    data: User
}