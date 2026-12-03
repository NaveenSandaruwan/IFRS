import type { LeaseDocument } from "@/types/lease-document"

const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5127/api"

type LeaseDocumentUploadInput = {
  leaseId: number
  description?: string
  documentTitle?: string
  file: File
}

export async function getLeaseDocumentsByLeaseId(leaseId: number) {
  return await fetchJson<LeaseDocument[]>(`/leasedocuments/lease/${leaseId}`)
}

export async function uploadLeaseDocument(payload: LeaseDocumentUploadInput) {
  const formData = new FormData()
  formData.append("LeaseId", String(payload.leaseId))

  if (payload.description?.trim()) {
    formData.append("Description", payload.description.trim())
  }

  if (payload.documentTitle?.trim()) {
    formData.append("DocumentTitle", payload.documentTitle.trim())
  }

  formData.append("File", payload.file)

  return await fetchJson<LeaseDocument>("/leasedocuments", {
    method: "POST",
    body: formData,
  })
}

export async function deleteLeaseDocument(documentId: number) {
  await fetchJson<void>(`/leasedocuments/${documentId}`, {
    method: "DELETE",
  })
}

export async function downloadLeaseDocument(document: LeaseDocument) {
  const token = localStorage.getItem("accessToken")
  const response = await fetch(`${baseUrl}/leasedocuments/${document.documentId}/download`, {
    method: "GET",
    credentials: "include",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!response.ok) {
    const message = await readError(response)
    throw new Error(message || `Request failed with ${response.status}`)
  }

  const blob = await response.blob()
  const fileName = buildDocumentFileName(document)
  const objectUrl = URL.createObjectURL(blob)
  const anchor = documentCreateElement("a")

  anchor.href = objectUrl
  anchor.download = fileName
  anchor.style.display = "none"

  documentAppendAndClick(anchor)
  URL.revokeObjectURL(objectUrl)
}

async function fetchJson<T>(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem("accessToken")

  const response = await fetch(`${baseUrl}${path}`, {
    credentials: "include",
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
    ...options,
  })

  if (!response.ok) {
    const message = await readError(response)
    throw new Error(message || `Request failed with ${response.status}`)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

async function readError(response: Response) {
  try {
    const data = await response.json()
    return data?.message || data?.error || ""
  } catch {
    return ""
  }
}

function buildDocumentFileName(document: LeaseDocument) {
  const extension = getExtensionFromContentType(document.contentType)
  const baseName = document.documentTitle?.trim() || `lease-document-${document.documentId}`
  const label = baseName.replace(/[\\/:*?"<>|]+/g, "-")

  return extension ? `${label}${extension}` : label
}

function getExtensionFromContentType(contentType: string | null) {
  switch (contentType?.toLowerCase()) {
    case "application/pdf":
      return ".pdf"
    case "image/jpeg":
      return ".jpg"
    case "image/png":
      return ".png"
    case "image/gif":
      return ".gif"
    case "image/webp":
      return ".webp"
    default:
      return ""
  }
}

function documentCreateElement(tagName: "a") {
  return document.createElement(tagName)
}

function documentAppendAndClick(anchor: HTMLAnchorElement) {
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
}
