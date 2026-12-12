import React from 'react';
import { Bell, BellOff, ChevronRight } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatRM } from '../lib/data';
import { StatusBadge } from './ui';

export default function NotificationCenter() {
  const { notifications, markAllRead } = useStore();
  const [open, setOpen] = React.useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative btn-ghost !px-2.5"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent-500 text-white text-[10px] font-bold flex items-center justify-center animate-pop">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-11 z-50 w-80 sm:w-96 card p-2 animate-pop max-h-[420px] overflow-y-auto scrollbar-thin">
            <div className="flex items-center justify-between px-3 py-2 sticky top-0 bg-white dark:bg-neutral-900 rounded-t-2xl">
              <p className="font-bold text-sm text-neutral-900 dark:text-white">Notifications</p>
              {unread > 0 && (
                <button onClick={markAllRead} className="text-xs font-semibold text-primary-600 hover:text-primary-700 cursor-pointer">
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="px-3 py-8 text-center text-sm text-neutral-400 flex flex-col items-center gap-2">
                <BellOff size={24} /> No notifications yet
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-3 py-3 rounded-xl flex gap-3 ${!n.read ? 'bg-primary-50/60 dark:bg-primary-900/20' : ''}`}
                >
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      n.type === 'urgent' ? 'bg-accent-500' : n.type === 'order' ? 'bg-sky-500' : n.type === 'payment' ? 'bg-primary-500' : 'bg-neutral-300'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-neutral-900 dark:text-white">{n.title}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{n.body}</p>
                    <p className="text-[10px] text-neutral-400 mt-1">{n.time}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function RecentOrdersWidget() {
  const { orders } = useStore();
  const recent = orders.slice(0, 3);
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold text-neutral-900 dark:text-white">Recent orders</h3>
        <ChevronRight size={16} className="text-neutral-400" />
      </div>
      <div className="space-y-2">
        {recent.map((o) => (
          <div key={o.id} className="flex items-center justify-between py-2 border-b border-neutral-50 dark:border-neutral-800 last:border-0">
            <div>
              <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{o.id}</p>
              <p className="text-xs text-neutral-400">{o.items.length} items</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-neutral-900 dark:text-white">{formatRM(o.total)}</p>
              <StatusBadge status={o.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
