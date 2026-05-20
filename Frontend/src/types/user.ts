export const USER_ROLES = ["admin", "user"] as const
export type UserRole = typeof USER_ROLES[number]

export type User = {
    userId: string
    fullName: string
    email: string
    role: UserRole
    cretaedAt?: string
}

export type CreateUserInput = {
    fullName: string
    email: string
    userRole: UserRole
    password: string
}

export type UpdateUserInput = {
    userId: string
    fullName: string
    email: string
    userRole: UserRole
}

export type UpdateUserResult = {
    message: string
    data: User
}