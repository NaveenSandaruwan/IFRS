const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"

type ApiOptions = {
    method?: "GET" | "POST" | "PUT" | "DELETE"
    body?: unknown
    headers?: Record<string, string>
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
    const { method = "GET", body, headers = {} } = options

    const token = localStorage.getItem("accessToken")

    const res = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
    })

    if (res.status === 401) {
        localStorage.removeItem("accessToken")
        window.location.reload()
    }

    if (!res.ok) {
        const message = await safeReadError(res)
        throw new Error(message || `Request failed with ${res.status}`)
    }

    return (await res.json()) as T
}

// TODO: Match with backend error format
async function safeReadError(res: Response) {
    try {
        const data = await res.json()
        return data?.message || data?.error || ""
    } catch {
        return ""
    }
}