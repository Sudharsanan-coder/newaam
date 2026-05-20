import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { useAuth } from './AuthContext'
import { listenNotifications } from '@/services/notificationService'
import { hubService } from '@/services/hubService'
import {
  processIncomingTransfer,
  updateOutgoingTransactionStatus,
} from '@/services/transactionService'
import { TRANSFER_STATUS } from '@/config/constants'
import { formatCurrency } from '@/utils/formatters'

const NotificationContext = createContext(null)

export function NotificationProvider({ children }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState([])
  const unsubNotifRef = useRef(null)
  const unsubHubRef = useRef(null)

  const unreadCount = notifications.filter((n) => !n.isRead).length

  const startListeners = useCallback(() => {
    // 1. Private notifications listener
    unsubNotifRef.current = listenNotifications((notifs) => {
      setNotifications(notifs)
    })

    // 2. Hub incoming transfer listener
    unsubHubRef.current = hubService.listenIncomingTransfers(async (transfer) => {
      try {
        const processed = await processIncomingTransfer(transfer)
        if (processed) {
          await hubService.updateHubTransferStatus(transfer.transferId, TRANSFER_STATUS.COMPLETED)
          toast.success(
            `Received ${formatCurrency(transfer.amount)} from ${transfer.fromBankId} via ${transfer.mode.toUpperCase()}`,
            { duration: 6000 }
          )
        }
      } catch (err) {
        console.error('Failed to process incoming transfer:', err)
        try {
          await hubService.updateHubTransferStatus(
            transfer.transferId,
            TRANSFER_STATUS.FAILED,
            err.message
          )
        } catch {}
      }
    })
  }, [])

  const stopListeners = useCallback(() => {
    unsubNotifRef.current?.()
    unsubHubRef.current?.()
    unsubNotifRef.current = null
    unsubHubRef.current = null
  }, [])

  useEffect(() => {
    if (user) {
      startListeners()
    } else {
      stopListeners()
      setNotifications([])
    }
    return stopListeners
  }, [user, startListeners, stopListeners])

  return (
    <NotificationContext.Provider value={{ notifications, unreadCount }}>
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  const ctx = useContext(NotificationContext)
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider')
  return ctx
}
