import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { ProtectedRoute, ManagerRoute, AdminRoute } from '@/components/shared/ProtectedRoute'

import Login from '@/pages/auth/Login'
import Dashboard from '@/pages/Dashboard'
import Customers from '@/pages/Customers'
import Accounts from '@/pages/accounts/Accounts'
import CreateAccount from '@/pages/accounts/CreateAccount'
import AccountDetails from '@/pages/accounts/AccountDetails'
import SendMoney from '@/pages/transfer/SendMoney'
import TransactionHistory from '@/pages/transactions/TransactionHistory'
import Notifications from '@/pages/notifications/Notifications'
import AuditLogs from '@/pages/AuditLogs'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import NotFound from '@/pages/NotFound'
import CustomerRegistration from '@/pages/registration/CustomerRegistration'
import RegistrationRequests from '@/pages/registration/RegistrationRequests'
import LoanManagement from '@/pages/loans/LoanManagement'
import ApplyLoan from '@/pages/loans/ApplyLoan'
import Portfolio from '@/pages/portfolio/Portfolio'
import BankManagement from '@/pages/banks/BankManagement'

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<CustomerRegistration />} />

      {/* Protected */}
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/accounts" element={<Accounts />} />
        <Route path="/accounts/new" element={<CreateAccount />} />
        <Route path="/accounts/:id" element={<AccountDetails />} />
        <Route path="/send-money" element={<SendMoney />} />
        <Route path="/transactions" element={<TransactionHistory />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/loans/apply" element={<ApplyLoan />} />

        {/* Manager+ */}
        <Route path="/audit-logs" element={<ManagerRoute><AuditLogs /></ManagerRoute>} />
        <Route path="/registrations" element={<ManagerRoute><RegistrationRequests /></ManagerRoute>} />
        <Route path="/loans" element={<ManagerRoute><LoanManagement /></ManagerRoute>} />

        {/* Admin only */}
        <Route path="/banks" element={<AdminRoute><BankManagement /></AdminRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
