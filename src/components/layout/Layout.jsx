import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { cn } from '@/lib/cn'

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/customers': 'Customers',
  '/accounts': 'Accounts',
  '/accounts/new': 'New Account',
  '/send-money': 'Send Money',
  '/transactions': 'Transactions',
  '/notifications': 'Notifications',
  '/audit-logs': 'Audit Logs',
  '/admin': 'Admin Dashboard',
}

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  const title = pageTitles[location.pathname]
    || (location.pathname.startsWith('/accounts/') ? 'Account Details' : 'BMS')

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop sidebar */}
      <div className="hidden md:flex flex-col w-64 flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
          <div
            className="absolute left-0 top-0 h-full w-64 animate-slide-in-right"
            onClick={(e) => e.stopPropagation()}
          >
            <Sidebar onMobileClose={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header
          onMenuClick={() => setMobileOpen(true)}
          title={title}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
