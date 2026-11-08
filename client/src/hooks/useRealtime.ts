import { useEffect } from 'react';
import { toast } from 'sonner';
import { queryClient } from '@/lib/queryClient';
import { connectSocket } from '@/lib/socket';
import { getAccessToken } from '@/lib/api';
import { useSiteStore } from '@/stores/site';
import type { AppNotification, Overview } from '@/types';

export function useRealtime() {
  const siteId = useSiteStore((state) => state.siteId);

  useEffect(() => {
    const token = getAccessToken();
    if (!token || !siteId) return;

    const socket = connectSocket(token);

    const join = () => socket.emit('site:join', siteId);

    const onUpdate = (payload: { siteId: string }) => {
      if (payload.siteId !== siteId) return;
      queryClient.invalidateQueries({ queryKey: ['overview', siteId] });
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      queryClient.invalidateQueries({ queryKey: ['inventory', siteId] });
      queryClient.invalidateQueries({ queryKey: ['shipments', siteId] });
      queryClient.invalidateQueries({ queryKey: ['notifications', siteId] });

      const cached = queryClient.getQueryData<Overview>(['overview', siteId]);
      if (cached) {
        queryClient.setQueryData<Overview>(['overview', siteId], (current) =>
          current ? { ...current, meta: { ...current.meta, generatedAt: new Date().toISOString() } } : current
        );
      }
    };

    const onNotification = (notification: AppNotification) => {
      queryClient.invalidateQueries({ queryKey: ['notifications', siteId] });
      if (notification.type === 'critical' || notification.type === 'warning') {
        toast(notification.title, {
          description: notification.message,
          duration: 5000,
        });
      }
    };

    const onConnectError = () => {
      // The query layer still works via HTTP; socket issues should not block the UI.
    };

    if (socket.connected) join();
    socket.on('connect', join);
    socket.on('site:update', onUpdate);
    socket.on('notification:new', onNotification);
    socket.on('connect_error', onConnectError);

    return () => {
      socket.off('connect', join);
      socket.off('site:update', onUpdate);
      socket.off('notification:new', onNotification);
      socket.off('connect_error', onConnectError);
    };
  }, [siteId]);
}
