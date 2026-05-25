import { useEffect, useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { HorizontalTabs } from "@/components/ui/horizontal-tabs"
import { PageHeader } from "@/components/ui/page-header"
import { BranchList } from "@/components/branch-management/branch-list"
import { BranchDetails } from "@/components/branch-management/branch-details"
import { BranchEdit } from "@/components/branch-management/branch-edit"
import type { Branch, BranchStatus, CreateBranchInput } from "@/types/branch"
import { useBranches } from "@/hooks/useBranches"
import { useToast } from "@/hooks/useToast"

const emptyForm: CreateBranchInput = {
    oracleCode: "",
    branchCode: "",
    branchName: "",
    lessee: "",
    status: "Active" as BranchStatus,
}

export function BranchManagementPage() {
    const [activeTab, setActiveTab] = useState<"list" | "details" | "editor">("list")
    const [selectedBranchId, setSelectedBranchId] = useState<number | null>(null)
    const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null)
    const [formValues, setFormValues] = useState<CreateBranchInput>(emptyForm)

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

    useEffect(() => {
        if (fetchError) {
            const message = fetchError instanceof Error ? fetchError.message : "Failed to fetch branch data."
            addToast({
                title: "Unable to Load Branch Data",
                description: message,
                type: "error",
            })
        }
    }, [fetchError, addToast])

    useEffect(() => {
        if (!selectedBranchId || activeTab === "list") {
            return
        }

        const loadBranch = async () => {
            try {
                const branch = await fetchBranch(selectedBranchId)
                setSelectedBranch(branch)
            } catch (error) {
                setSelectedBranch(null)
                addToast({
                    title: "Unable to Load Branch Details",
                    description: error instanceof Error ? error.message : "Failed to fetch branch details.",
                    type: "error",
                })
            }
        }

        loadBranch()
    }, [selectedBranchId, activeTab, fetchBranch, addToast])

    const handleTabChange = (value: string) => {
        const nextTab = value as "list" | "details" | "editor"

        if (nextTab === "list") {
            setSelectedBranchId(null)
            setSelectedBranch(null)
            setFormValues(emptyForm)
            resetErrors()
        }

        setActiveTab(nextTab)
    }

    const handleAddBranchClick = () => {
        setSelectedBranchId(null)
        setSelectedBranch(null)
        setFormValues(emptyForm)
        setActiveTab("editor")
    }

    const handleViewClick = (branchId: number) => {
        setSelectedBranchId(branchId)
        setActiveTab("details")
    }

    const handleEditClick = (branchId: number) => {
        const branch = branchData.find((item) => item.branchId === branchId)

        if (!branch) {
            addToast({
                title: "Branch Not Found",
                description: "The selected branch no longer exists.",
                type: "error",
            })
            return
        }

        setSelectedBranchId(branchId)
        setSelectedBranch(branch)
        setFormValues({
            oracleCode: branch.oracleCode,
            branchCode: branch.branchCode,
            branchName: branch.branchName,
            lessee: branch.lessee,
            status: branch.status,
        })
        setActiveTab("editor")
    }

    const handleSubmit = async (payload: CreateBranchInput) => {
        try {
            if (isEditing && selectedBranchId) {
                await editBranch(selectedBranchId, {
                    branchId: selectedBranchId,
                    ...payload,
                })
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
            setFormValues(emptyForm)
            setSelectedBranchId(null)
            setSelectedBranch(null)
            setActiveTab("list")
        } catch (error) {
            addToast({
                title: "Unable to Save Branch",
                description: error instanceof Error ? error.message : "An unexpected error occurred while saving the branch.",
                type: "error",
            })
        }
    }

    const handleCancelEdit = () => {
        setFormValues(emptyForm)
        setActiveTab("list")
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
                        onClick={handleAddBranchClick}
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
                onChange={handleTabChange}
            />

            {activeTab === "list" ? (
                <BranchList
                    loading={fetchListLoading}
                    error={fetchError}
                    branchData={branchData}
                    onRetry={refresh}
                    onViewClick={handleViewClick}
                    onEditClick={handleEditClick}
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
                    initialFormValues={formValues}
                    isEditing={isEditing}
                    onSubmit={handleSubmit}
                    onCancel={handleCancelEdit}
                />
            )}
        </section>
    )
}
