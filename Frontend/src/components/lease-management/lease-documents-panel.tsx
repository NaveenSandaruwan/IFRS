import { useEffect, useRef, useState } from "react";
import {
  Loader2,
  Upload,
  FileText,
  Paperclip,
  Eye,
  Download,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { RoleGate } from "@/components/auth/role-gate";
import { useToast } from "@/hooks/useToast";
import type { LeaseDocument } from "@/types/lease-document";
import {
  deleteLeaseDocument,
  downloadLeaseDocument,
  getLeaseDocumentsByLeaseId,
  uploadLeaseDocument,
} from "@/api/lease-documents.api";
import { LeaseDocumentDetailsDialog } from "./lease-document-details-dialog";

type LeaseDocumentsPanelProps = {
  leaseId: number | null | undefined;
  mode: "view" | "edit";
};

export function LeaseDocumentsPanel({
  leaseId,
  mode,
}: LeaseDocumentsPanelProps) {
  const { addToast } = useToast();
  const [documents, setDocuments] = useState<LeaseDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [documentTitle, setDocumentTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletionTarget, setDeletionTarget] = useState<LeaseDocument | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedDocument, setSelectedDocument] =
    useState<LeaseDocument | null>(null);

  useEffect(() => {
    let isActive = true;

    async function loadDocuments() {
      if (!leaseId) {
        setDocuments([]);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const nextDocuments = await getLeaseDocumentsByLeaseId(leaseId);
        if (isActive) {
          setDocuments(nextDocuments);
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load lease documents.";
        if (isActive) {
          setDocuments([]);
          setError(message);
        }
        addToast({
          title: "Unable to load documents",
          description: message,
          type: "error",
        });
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadDocuments();

    return () => {
      isActive = false;
    };
  }, [addToast, leaseId]);

  async function handleUpload() {
    if (!leaseId || !file) {
      addToast({
        title: "Missing document",
        description: "Choose a file before attaching a document.",
        type: "error",
      });
      return;
    }

    if (!documentTitle.trim()) {
      addToast({
        title: "Missing title",
        description: "Enter a document title before attaching a document.",
        type: "error",
      });
      return;
    }

    try {
      setSaving(true);
      await uploadLeaseDocument({ leaseId, description, documentTitle, file });
      setDescription("");
      setDocumentTitle("");
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      await refreshDocuments();
      addToast({
        title: "Document attached",
        description: "The lease document was saved successfully.",
        type: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to save document.";
      addToast({ title: "Upload failed", description: message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(documentId: number) {
    try {
      setDeletionTarget(null);
      setSaving(true);
      await deleteLeaseDocument(documentId);
      await refreshDocuments();
      addToast({
        title: "Document deleted",
        description: "The lease document was removed successfully.",
        type: "success",
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete document.";
      addToast({ title: "Delete failed", description: message, type: "error" });
    } finally {
      setSaving(false);
    }
  }

  function requestDelete(document: LeaseDocument) {
    setDeletionTarget(document);
  }

  async function confirmDelete(document: LeaseDocument) {
    await handleDelete(document.documentId);
  }

  async function handleDownload(document: LeaseDocument) {
    try {
      await downloadLeaseDocument(document);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to download document.";
      addToast({
        title: "Download failed",
        description: message,
        type: "error",
      });
    }
  }

  async function refreshDocuments() {
    if (!leaseId) {
      setDocuments([]);
      return;
    }

    const nextDocuments = await getLeaseDocumentsByLeaseId(leaseId);
    setDocuments(nextDocuments);
  }

  return (
    <div className="rounded-2xl border p-5">
      <SectionHeader
        icon={<FileText className="size-4 text-muted-foreground" />}
        title="Lease Documents"
      />

      {mode === "edit" ? (
        <RoleGate allowedRoles={["admin", "data_entry"]}>
          <div className="mt-4 rounded-xl border border-dashed bg-muted/20 p-4">
            <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
              <label className="text-sm font-medium text-foreground">
                Description
                <input
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Signed lease agreement"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </label>
              <label className="text-sm font-medium text-foreground">
                Document Title
                <input
                  value={documentTitle}
                  onChange={(event) => setDocumentTitle(event.target.value)}
                  placeholder="Signed Lease Agreement"
                  className="mt-2 w-full rounded-lg border bg-background px-3 py-2 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-ring/40"
                />
              </label>
              <div className="flex flex-wrap items-end gap-2 md:mb-[2px]">
                <input
                  ref={fileInputRef}
                  id="lease-document-file-input"
                  type="file"
                  accept=".pdf,image/*"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                  className="sr-only"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer"
                >
                  <Paperclip className="size-4" />
                  <span>Choose File</span>
                </Button>
                <div className="flex min-h-10 items-center rounded-lg border bg-background px-3 py-2 text-sm text-muted-foreground">
                  {file?.name ?? "No file selected"}
                </div>
                <Button
                  type="button"
                  onClick={handleUpload}
                  disabled={saving || !file}
                >
                  {saving ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  <span>Attach Document</span>
                </Button>
              </div>
            </div>
          </div>
        </RoleGate>
      ) : null}

      <div className="mt-4 overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="border-b bg-muted/90 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left">Document Title</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td
                    className="px-4 py-8 text-center text-muted-foreground"
                    colSpan={2}
                  >
                    <div className="flex items-center justify-center gap-3">
                      <Loader2 className="size-4 animate-spin" />
                      <span>Loading documents...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    className="px-4 py-8 text-center text-destructive"
                    colSpan={2}
                  >
                    {error}
                  </td>
                </tr>
              ) : documents.length > 0 ? (
                documents.map((document) => (
                  <tr
                    key={document.documentId}
                    className="transition-colors hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-medium">
                      {document.documentTitle ?? "--"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="cursor-pointer"
                          onClick={() => setSelectedDocument(document)}
                        >
                          <Eye className="size-4" />
                          <span>View More</span>
                        </Button>

                        {mode === "view" ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="cursor-pointer"
                            onClick={() => void handleDownload(document)}
                          >
                            <Download className="size-4" />
                            <span>Download</span>
                          </Button>
                        ) : null}

                        {mode === "edit" ? (
                          <RoleGate allowedRoles={["admin"]}>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="cursor-pointer border-destructive/40 text-destructive hover:bg-destructive/5"
                              onClick={() => requestDelete(document)}
                              disabled={saving}
                            >
                              <Trash2 className="size-4" />
                              <span>Delete</span>
                            </Button>
                          </RoleGate>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    className="px-4 py-8 text-center text-muted-foreground"
                    colSpan={2}
                  >
                    No documents attached.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <LeaseDocumentDetailsDialog
        open={selectedDocument !== null}
        document={selectedDocument}
        mode={mode}
        saving={saving}
        onClose={() => setSelectedDocument(null)}
        onDownload={(document) => void handleDownload(document)}
        onDelete={(documentId) => {
          const document = documents.find(
            (item) => item.documentId === documentId,
          );
          if (document) {
            requestDelete(document);
          }
        }}
      />

      {deletionTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border bg-background p-5 shadow-2xl">
            <h3 className="text-lg font-semibold">Confirm deletion</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Delete &ldquo;{deletionTarget.documentTitle ?? "this document"}
              &rdquo;? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeletionTarget(null)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => void confirmDelete(deletionTarget)}
                disabled={saving}
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SectionHeader({
  icon,
  title,
}: {
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2 border-b pb-3">
      {icon}
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
    </div>
  );
}
