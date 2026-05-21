import { useEffect, useState } from "react"
import type { CreateUserInput, User } from "@/types/user"
import { getUsers, createUser, updateUser, deleteUser } from "@/api/users.api"

export function useUsers() {
    const [data, setData] = useState<User[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<unknown>(null)

    async function refresh() {
        setLoading(true)
        setError(null)
        try {
            const users = await getUsers()
            setData(users)
        } catch (err) {
            setError(err)
        } finally {
            setLoading(false)
        }
    }

    async function addUser(payload: CreateUserInput) {
        const created = await createUser(payload)
        setData((prev) => [...prev, created])
        return created
    }

    async function editUser(id: number, payload: CreateUserInput) {
        const update_payload = {
            fullName: payload.fullName,
            email: payload.email,
            role: payload.role
        }
        const updated = await updateUser(id, update_payload)
        setData((prev) => prev.map((u) => (u.userId === id ? updated : u)))
        return updated
    }

    async function removeUser(id: number) {
        await deleteUser(id)
        setData((prev) => prev.filter((u) => u.userId !== id))
    }

    useEffect(() => {
        refresh()
    }, [])

    return {  data, loading, error, refresh, addUser, editUser, removeUser }
}