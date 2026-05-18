export const USER_ROLES = ["Admin", "User"] as const
export type UserRole = typeof USER_ROLES[number]

export type User = {
    id: string
    name: string
    email: string
    role: UserRole
}

export type CreateUserInput = {
    name: string
    email: string
    role: UserRole
    password: string
}