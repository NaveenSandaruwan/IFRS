import { type User } from "@/types/user"

export type RolePermissionRow = {
  permission: string
  admin: boolean
  user: boolean
}

export const userData: User[] = [
  {
    id: "u-001",
    name: "Ariana Campos",
    email: "ariana.campos@ifrsbank.com",
    role: "Admin",
  },
  {
    id: "u-002",
    name: "Michael Perera",
    email: "michael.perera@ifrsbank.com",
    role: "User",
  },
  {
    id: "u-003",
    name: "Sasha Lim",
    email: "sasha.lim@ifrsbank.com",
    role: "User",
  },
  {
    id: "u-004",
    name: "Nirmal Fernando",
    email: "nirmal.fernando@ifrsbank.com",
    role: "User",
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
