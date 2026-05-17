import { useState } from "react"
import { login } from "@/api/auth.api"

export function useAuth() {
    const [loading, setLoading] = useState(false)

    async function signIn(email: string, password: string) {
        setLoading(true)
        try {
            const { accesstoken, user } = await login({ email, password })
            localStorage.setItem("accessToken", accesstoken)
            localStorage.setItem("user", JSON.stringify(user))
        } finally {
            setLoading(false)
        }
    }

    function signOut() {
        localStorage.removeItem("accessToken")
        localStorage.removeItem("user")
    }

    return { loading, signIn, signOut }
}