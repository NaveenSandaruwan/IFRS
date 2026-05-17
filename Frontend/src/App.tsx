import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { AppLayout } from "@/layouts/app-layout"
import { BranchManagementPage } from "@/pages/branch-management-page"
import { DashboardPage } from "@/pages/dashboard-page"
import { LessorManagementPage } from "@/pages/lessor-management-page"
import { UserManagementPage } from "@/pages/user-management-page"
import { LoginPage } from "@/pages/login-page"
import { NotFoundPage } from "@/pages/not-found-page"

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="branch-management" element={<BranchManagementPage />} />
          <Route path="lessor-management" element={<LessorManagementPage />} />
          <Route path="user-management" element={<UserManagementPage />} />
        </Route>
        <Route path="login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
