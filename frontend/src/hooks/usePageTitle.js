import { useEffect } from 'react'
import { useChatStore } from '../store/chatStore'
import { useNotifStore } from '../store/notifStore'

export function usePageTitle() {
  const { unread } = useChatStore()
  const { unreadCount } = useNotifStore()

  useEffect(() => {
    const msgUnread = Object.values(unread).reduce((a, b) => a + b, 0)
    const total = msgUnread + unreadCount

    if (total > 0) {
      document.title = `(${total > 99 ? '99+' : total}) LTM Connect`
    } else {
      document.title = 'LTM Connect'
    }

    return () => { document.title = 'LTM Connect' }
  }, [unread, unreadCount])
}
