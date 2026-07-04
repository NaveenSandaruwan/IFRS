export type LeaseDocument = {
  documentId: number
  leaseId: number
  documentTitle: string | null
  description: string | null
  contentType: string | null
  createdAt: string
  updatedAt: string
}