import { createPortal } from "react-dom";
import { Download, X, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RoleGate } from "@/components/auth/role-gate";
import type { LeaseDocument } from "@/types/lease-document";

type LeaseDocumentDetailsDialogProps = {
  open: boolean;
  document: LeaseDocument | null;
  mode: "view" | "edit";
  saving?: boolean;
  onClose: () => void;
  onDownload: (document: LeaseDocument) => void;
  onDelete: (documentId: number) => void;
};

export function LeaseDocumentDetailsDialog({
  open,
  document: leaseDocument,
  mode,
  saving = false,
  onClose,
  onDownload,
  onDelete,
}: LeaseDocumentDetailsDialogProps) {
  if (!open || !leaseDocument) {
    return null;
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border bg-background shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b p-5">
          <div>
            <h3 className="text-lg font-semibold">Document Details</h3>
            <p className="text-sm text-muted-foreground">
              View the document metadata and available actions.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-1">
          <DetailItem
            label="Document Title"
            value={leaseDocument.documentTitle ?? "--"}
          />
          <DetailItem
            label="Description"
            value={leaseDocument.description ?? "--"}
          />
          {/* <DetailItem label="Lease ID" value={String(leaseDocument.leaseId)} />
          <DetailItem
            label="Content Type"
            value={leaseDocument.contentType ?? "--"}
          />
          <DetailItem
            label="Created At"
            value={formatDateTime(leaseDocument.createdAt)}
          /> */}
          <DetailItem
            label="Updated At"
            value={formatDateTime(leaseDocument.updatedAt)}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t p-5">
          {mode === "view" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => onDownload(leaseDocument)}
            >
              <Download className="size-4" />
              <span>Download</span>
            </Button>
          ) : null}

          {/* {mode === "edit" ? (
            <RoleGate allowedRoles={["admin"]}>
              <Button
                type="button"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/5"
                onClick={() => onDelete(leaseDocument.documentId)}
                disabled={saving}
              >
                <Trash2 className="size-4" />
                <span>Delete</span>
              </Button>
            </RoleGate>
          ) : null} */}

          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>,
    window.document.body,
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-muted/20 p-4">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 break-words text-sm font-medium text-foreground">
        {value}
      </div>
    </div>
  );
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
