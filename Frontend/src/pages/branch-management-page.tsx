import { useEffect, useMemo, useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { BranchList } from "@/components/branch-management/branch-list"
import { BranchDetails } from "@/components/branch-management/branch-details"
import { BranchEdit } from "@/components/branch-management/branch-edit"
import type { Branch, CreateBranchInput } from "@/types/branch"
import { useBranches } from "@/hooks/useBranches"
import { useToast } from "@/hooks/useToast"

const emptyFormValues: CreateBranchInput = {
    oracleCode: "",
    branchCode: "",
    branchName: "",
    lessee: "",
    status: "Active",
}

export function BranchManagementPage() {
    const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">("list")
    const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
    const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)

    const {
        data: branchData,
        fetchListLoading,
        fetchBranchLoading,
        mutationLoading,
        fetchError,
        fetchBranchError,
        fetchBranch,
        addBranch,
        editBranch,
        refresh,
        resetErrors,
    } = useBranches()
    const { addToast } = useToast()

    const isEditing = activeTab === "editor" && selectedBranchId !== null

    const initialFormValues = useMemo(() => {
        if (!selectedBranch) {
            return emptyFormValues
        }

        return {
            oracleCode: selectedBranch.oracleCode,
            branchCode: selectedBranch.branchCode,
            branchName: selectedBranch.branchName,
            lessee: selectedBranch.lessee,
            status: selectedBranch.status,
        }
    }, [selectedBranch])

    useEffect(() => {
        if (fetchError) {
            addToast({
                title: "Unable to Load Branch Data",
                description: fetchError instanceof Error ? fetchError.message : "Failed to fetch branch data.",
                type: "error",
            })
        }
    }, [fetchError, addToast])

    useEffect(() => {
        if (fetchBranchError) {
            addToast({
                title: "Unable to Load Branch Details",
                description:
                    fetchBranchError instanceof Error
                        ? fetchBranchError.message
                        : "Failed to fetch branch details.",
                type: "error",
            })
        }
    }, [fetchBranchError, addToast])

    useEffect(() => {
        if (activeTab === "list") {
            setSelectedBranchId(null)
            setSelectedBranch(null)
            resetErrors()
            return
        }

        if (selectedBranchId === null) {
            setSelectedBranch(null)
            return
        }

        let isCurrent = true

        const loadBranch = async () => {
            try {
                const branch = await fetchBranch(selectedBranchId)
                if (isCurrent) {
                    setSelectedBranch(branch)
                }
            } catch {
                if (isCurrent) {
                    setSelectedBranch(null)
                }
            }
        }

        void loadBranch()

        return () => {
            isCurrent = false
        }
    }, [activeTab, selectedBranchId, fetchBranch, resetErrors])

    const handleSubmit = async (payload: CreateBranchInput) => {
        try {
            if (isEditing && selectedBranchId !== null) {
                await editBranch(selectedBranchId, { branchId: selectedBranchId, ...payload })
                addToast({
                    title: "Branch Updated",
                    description: `Branch "${payload.branchName}" has been updated successfully.`,
                    type: "success",
                })
            } else {
                await addBranch(payload)
                addToast({
                    title: "Branch Created",
                    description: `Branch "${payload.branchName}" has been created successfully.`,
                    type: "success",
                })
            }

            await refresh()
            setSelectedBranchId(null)
            setSelectedBranch(null)
            setActiveTab("list")
        } catch (error) {
            addToast({
                title: "Error",
                description: error instanceof Error ? error.message : "An error occurred while saving the branch.",
                type: "error",
            })
        }
    }

    return (
        <section className="mx-auto w-full max-w-6xl space-y-6">
            <PageHeader
                title="Branch Management"
                description="All registered branches and their lease status."
                actions={
                    <Button
                        size="lg"
                        className="cursor-pointer px-4"
                        onClick={() => {
                            setSelectedBranchId(null)
                            setSelectedBranch(null)
                            setActiveTab("editor")
                        }}
                    >
                        <Plus className="size-4" />
                        <span>Add Branch</span>
                    </Button>
                }
            />

            <HorizontalTabs
                tabs={[
                    { value: "list", label: "Branch List" },
                    { value: "details", label: "Branch Details" },
                    { value: "editor", label: "Branch Editor" },
                ]}
                value={activeTab}
                onChange={(value) => {
                    if (value === "editor" && selectedBranchId === null) {
                        setSelectedBranch(null)
                    }

                    setActiveTab(value as "list" | "details" | "editor")
                }}
            />

            {activeTab === "list" ? (
                <BranchList
                    loading={fetchListLoading}
                    error={fetchError}
                    branchData={branchData}
                    onViewClick={(branchId) => {
                        setSelectedBranchId(branchId)
                        setActiveTab("details")
                    }}
                    onEditClick={(branchId) => {
                        setSelectedBranchId(branchId)
                        setActiveTab("editor")
                    }}
                    onRetry={refresh}
                />
            ) : activeTab === "details" ? (
                <BranchDetails
                    selectedBranch={selectedBranch}
                    error={fetchBranchError}
                    isLoading={fetchBranchLoading}
                />
            ) : (
                <BranchEdit
                    isLoading={mutationLoading}
                    initialFormValues={initialFormValues}
                    isEditing={isEditing}
                    onSubmit={handleSubmit}
                    onCancel={() => {
                        setSelectedBranchId(null)
                        setSelectedBranch(null)
                        setActiveTab("list")
                    }}
                />
            )}
        </section>
    )
}