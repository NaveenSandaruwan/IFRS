import { type User } from "@/types/user"

export type RolePermissionRow = {
  permission: string
  admin: boolean
  user: boolean
}

export const userData: User[] = [
  {
    userId: "u-001",
    fullName: "Ariana Campos",
    email: "ariana.campos@ifrsbank.com",
    role: "admin",
  },
  {
    userId: "u-002",
    fullName: "Michael Perera",
    email: "michael.perera@ifrsbank.com",
    role: "user",
  },
  {
    userId: "u-003",
    fullName: "Sasha Lim",
    email: "sasha.lim@ifrsbank.com",
    role: "user",
  },
  {
    userId: "u-004",
    fullName: "Nirmal Fernando",
    email: "nirmal.fernando@ifrsbank.com",
    role: "user",
  },
]

export const rolePermissionMatrix: RolePermissionRow[] = [
  {
    permission: "View leases",
    admin: true,
    user: true,
  },
  {
    permission: "Add/edit leases",
    admin: true,
    user: true,
  },
  {
    permission: "Delete records",
    admin: true,
    user: false,
  },
  {
    permission: "IFRS reports",
    admin: true,
    user: true,
  },
  {
    permission: "User management",
    admin: true,
    user: false,
  },
]
