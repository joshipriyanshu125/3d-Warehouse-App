import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertOctagon, AlertTriangle, Bell, CheckCheck, CheckCircle2, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';
import { useSiteStore } from '@/stores/site';
import { cn, formatRelative } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import type { AppNotification } from '@/types';

const TYPE_META = {
  info: { icon: Info, className: 'bg-brand-50 text-brand-600 border-brand-100' },
  success: { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
  warning: { icon: AlertTriangle, className: 'bg-amber-50 text-amber-600 border-amber-100' },
  critical: { icon: AlertOctagon, className: 'bg-rose-50 text-rose-600 border-rose-100' },
} as const;

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const siteId = useSiteStore((state) => state.siteId);

  const { data, isLoading } = useQuery({
    queryKey: ['notifications', siteId],
    queryFn: () => api.notifications.list(siteId ?? undefined),
    enabled: Boolean(siteId),
    refetchInterval: 60_000,
  });

  const markAll = useMutation({
    mutationFn: () => api.notifications.markAllRead(siteId ?? undefined),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', siteId] }),
  });

  const markOne = useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', siteId] }),
  });

  const notifications = data?.notifications ?? [];
  const unread = data?.unread ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-ink-200 bg-white/90 text-ink-500 shadow-sm transition-colors hover:border-ink-300 hover:text-ink-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30"
          aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        >
          <Bell className="h-4 w-4" />
          {unread > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
              {unread > 9 ? '9+' : unread}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[380px] p-0">
        <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3.5">
          <div>
            <h3 className="text-[13px] font-semibold text-ink-900">Notifications</h3>
            <p className="text-[10.5px] text-ink-400">
              {unread ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'You are all caught up'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-[10.5px] text-ink-500"
            onClick={() => markAll.mutate()}
            disabled={!unread || markAll.isPending}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark all read
          </Button>
        </div>

        <div className="scrollbar-thin max-h-[360px] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex gap-3 rounded-xl p-2">
                  <div className="h-8 w-8 animate-pulse rounded-lg bg-ink-100" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-2.5 w-2/3 animate-pulse rounded bg-ink-100" />
                    <div className="h-2 w-full animate-pulse rounded bg-ink-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-50 text-ink-400">
                <Bell className="h-4 w-4" />
              </div>
              <p className="mt-3 text-[12px] font-semibold text-ink-700">No notifications yet</p>
              <p className="mt-1 text-[11px] text-ink-400">
                Site alerts and live shipment updates will show up here.
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onOpen={() => {
                  if (!notification.read) markOne.mutate(notification.id);
                  setOpen(false);
                  if (notification.link) navigate(notification.link);
                }}
              />
            ))
          )}
        </div>

        <div className="border-t border-ink-100 px-4 py-2.5 text-center">
          <button
            type="button"
            className="text-[10.5px] font-semibold text-brand-600 hover:text-brand-700"
            onClick={() => {
              setOpen(false);
              navigate('/settings');
            }}
          >
            Notification preferences
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NotificationRow({
  notification,
  onOpen,
}: {
  notification: AppNotification;
  onOpen: () => void;
}) {
  const meta = TYPE_META[notification.type] ?? TYPE_META.info;
  const Icon = meta.icon;

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        'flex w-full items-start gap-3 border-b border-ink-50 px-4 py-3 text-left transition-colors last:border-0 hover:bg-ink-50/70',
        !notification.read && 'bg-brand-50/30'
      )}
    >
      <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', meta.className)}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={cn('text-[12px] leading-snug', notification.read ? 'font-medium text-ink-700' : 'font-semibold text-ink-900')}>
            {notification.title}
          </span>
          {!notification.read ? <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /> : null}
        </span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink-400">{notification.message}</span>
        <span className="mt-1 block text-[9.5px] font-medium uppercase tracking-[0.08em] text-ink-300">
          {formatRelative(notification.createdAt)}
        </span>
      </span>
    </button>
  );
}
