import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, CreditCard, ArrowRightLeft,
  History, Bell, FileText, ShieldCheck, LogOut,
  Building2, Plus, ChevronRight, TrendingUp, Landmark, UserCheck,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { useAuth } from '@/context/AuthContext'
import { useNotifications } from '@/context/NotificationContext'
import { BANK_NAME, BANK_ID, theme } from '@/config/constants'
import { toast } from 'sonner'

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', roles: ['teller', 'manager', 'admin'] },
  { label: 'Portfolio', icon: TrendingUp, path: '/portfolio', roles: ['teller', 'manager', 'admin'] },
  { label: 'Customers', icon: Users, path: '/customers', roles: ['teller', 'manager', 'admin'] },
  { label: 'Accounts', icon: CreditCard, path: '/accounts', roles: ['teller', 'manager', 'admin'] },
  { label: 'Send Money', icon: ArrowRightLeft, path: '/send-money', roles: ['teller', 'manager', 'admin'] },
  { label: 'Transactions', icon: History, path: '/transactions', roles: ['teller', 'manager', 'admin'] },
  { label: 'Apply Loan', icon: Landmark, path: '/loans/apply', roles: ['teller', 'manager', 'admin'] },
  { label: 'Notifications', icon: Bell, path: '/notifications', roles: ['teller', 'manager', 'admin'], badge: true },
  { label: 'Audit Logs', icon: FileText, path: '/audit-logs', roles: ['manager', 'admin'] },
  { label: 'Account Requests', icon: UserCheck, path: '/registrations', roles: ['manager', 'admin'] },
  { label: 'Loan Management', icon: Landmark, path: '/loans', roles: ['manager', 'admin'] },
  { label: 'Bank Management', icon: Building2, path: '/banks', roles: ['admin'] },
  { label: 'Admin', icon: ShieldCheck, path: '/admin', roles: ['admin'] },
]

export function Sidebar({ collapsed, onMobileClose }) {
  const { staff, logout, isAdmin, isManager } = useAuth()
  const { unreadCount } = useNotifications()
  const navigate = useNavigate()

  const hasRole = (roles) => {
    if (!staff?.role) return false
    if (roles.includes('admin') && isAdmin) return true
    if (roles.includes('manager') && isManager) return true
    if (roles.includes('teller')) return true
    return false
  }

  const handleLogout = async () => {
    await logout()
    toast.success('Signed out successfully')
    navigate('/login')
  }

  return (
    <aside className={cn('flex flex-col h-full', `bg-gradient-to-b ${theme.gradient}`)}>
      {/* Bank Logo */}
      <div className="px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-white font-semibold text-sm truncate leading-tight">{BANK_NAME}</p>
              <p className="text-white/60 text-xs font-medium">Banking System</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Action */}
      {!collapsed && (
        <div className="px-4 pt-4">
          <NavLink
            to="/accounts/new"
            onClick={onMobileClose}
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Account
          </NavLink>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-0.5 overflow-y-auto">
        {navItems.filter((item) => hasRole(item.roles)).map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onMobileClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group relative',
                isActive
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className={cn('h-4 w-4 flex-shrink-0', isActive ? 'text-white' : 'text-white/70')} />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge && unreadCount > 0 && (
                      <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-400 text-xs font-semibold text-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                    {isActive && <ChevronRight className="h-3.5 w-3.5 text-white/60 ml-auto" />}
                  </>
                )}
                {collapsed && item.badge && unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-400" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Staff Profile + Logout */}
      <div className="px-4 py-4 border-t border-white/10">
        {!collapsed && staff && (
          <div className="flex items-center gap-3 px-3 py-2 mb-2 rounded-xl bg-white/10">
            <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-white">
                {staff.name?.charAt(0)?.toUpperCase() || '?'}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-semibold truncate">{staff.name}</p>
              <p className="text-white/50 text-xs capitalize">{staff.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 w-full px-3 py-2.5 rounded-xl',
            'text-white/70 hover:text-white hover:bg-white/10 transition-colors',
            'text-sm font-medium',
          )}
        >
          <LogOut className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  )
}
