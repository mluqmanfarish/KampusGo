import React, { useState } from 'react';
import { Bell, X, CheckCheck, Package, Bike, UtensilsCrossed, Wallet } from 'lucide-react';
import type { AppNotification } from '../types';

interface NotificationCenterProps {
  notifications: AppNotification[];
  activeToasts: AppNotification[];
  open: boolean;
  onClose: () => void;
  onDismissToast: (id: string) => void;
  onMarkAllRead: () => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  activeToasts,
  open,
  onClose,
  onDismissToast,
  onMarkAllRead,
}) => {
  const [browserPermission, setBrowserPermission] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const requestPushPermission = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setBrowserPermission(perm);
  };

  const getIcon = (kind: AppNotification['kind']) => {
    switch (kind) {
      case 'courier':
        return <Bike className="w-4 h-4 text-brand dark:text-brand-glow shrink-0" />;
      case 'parcel':
        return <Package className="w-4 h-4 text-sky-400 shrink-0" />;
      case 'wallet':
        return <Wallet className="w-4 h-4 text-emerald-500 shrink-0" />;
      default:
        return <UtensilsCrossed className="w-4 h-4 text-amber-500 shrink-0" />;
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Live Push Notification Toast Stack */}
      <div className="fixed top-16 sm:top-20 right-3 sm:right-4 z-50 flex flex-col gap-2 w-[340px] max-w-[calc(100vw-1.5rem)] pointer-events-none">
        {activeToasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl liquid-glass-sheet transition-all duration-200"
          >
            <div className="mt-0.5 p-2 rounded-xl bg-black/5 dark:bg-white/8">
              {getIcon(toast.kind)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {toast.title}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-snug">
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onDismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Slide-over Notification Drawer (bottom sheet on mobile) */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-black/45 backdrop-blur-xs"
          onClick={onClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[88dvh] sm:max-h-full h-auto sm:h-full rounded-t-[28px] sm:rounded-none liquid-glass-sheet flex flex-col overflow-hidden"
          >
            <div className="w-10 h-1 rounded-full bg-zinc-400/50 dark:bg-white/25 mx-auto mt-2.5 sm:hidden shrink-0" />
            <div className="flex items-center justify-between px-5 py-3.5 sm:py-4 border-b border-black/8 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-brand dark:text-brand-glow" />
                <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Notifications
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-black/5 dark:hover:bg-white/8 whitespace-nowrap shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark read
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close notifications"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-500 hover:bg-black/5 dark:hover:bg-white/8"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {browserPermission !== 'granted' && browserPermission !== 'unsupported' && (
              <div className="px-5 py-3 bg-brand/8 border-b border-brand/15 flex items-center justify-between gap-3">
                <p className="text-xs text-zinc-700 dark:text-zinc-300">
                  Enable browser alerts for courier arrivals &amp; parcel drops.
                </p>
                <button
                  type="button"
                  onClick={requestPushPermission}
                  className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover whitespace-nowrap shrink-0"
                >
                  Enable
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-black/6 dark:divide-white/8">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-500">
                  No notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-5 py-4 flex items-start gap-3 ${
                      !n.read ? 'bg-brand/[0.05]' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-black/5 dark:bg-white/6 mt-0.5">
                      {getIcon(n.kind)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {n.title}
                        </p>
                        <span className="text-xs text-zinc-500 font-mono-tabular shrink-0">
                          {formatTime(n.timestamp)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
