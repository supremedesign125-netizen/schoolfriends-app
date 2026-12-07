import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  ShieldCheck,
  UserPlus,
  MessageCircle,
  Layers,
  Loader2,
} from 'lucide-react';
import { SupabaseStatusBanner } from '../components/SupabaseStatusBanner';
import { supabaseSocialService } from '../services';
import { AppRoute, AuthSessionUser, NotificationItem } from '../types';

interface NotificationsPageProps {
  authUser?: AuthSessionUser | null;
  onNavigate?: (route: AppRoute) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  authUser,
  onNavigate,
}) => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyUnread, setOnlyUnread] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    const res = await supabaseSocialService.listRealNotifications();
    setLoading(false);
    if (res.ok && res.data) {
      setItems(res.data);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications, authUser?.id]);

  const visibleItems = onlyUnread ? items.filter((n) => n.unread) : items;

  const iconForType = (type: NotificationItem['type']) => {
    switch (type) {
      case 'friend_request':
        return <UserPlus className="w-5 h-5 text-[#8650CF]" />;
      case 'message_request':
        return <MessageCircle className="w-5 h-5 text-[#58B9F5]" />;
      case 'group':
        return <Layers className="w-5 h-5 text-[#F47C98]" />;
      case 'safety':
        return <ShieldCheck className="w-5 h-5 text-[#15805A] dark:text-[#75D8B2]" />;
    }
  };

  const handleNotificationClick = (type: NotificationItem['type']) => {
    if (!onNavigate) return;
    if (type === 'friend_request') onNavigate('friend-requests');
    else if (type === 'message_request') onNavigate('messages');
    else if (type === 'group') onNavigate('groups');
    else if (type === 'safety') onNavigate('settings');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-[#29233A] dark:text-white">
            Notifications
          </h2>
          <p className="text-sm text-[#655E7A] dark:text-[#B6ACC9]">
            Suis tes demandes d’amitié, messages et alertes de sécurité.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyUnread((v) => !v)}
            className={`min-h-[42px] px-4 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF] ${
              onlyUnread
                ? 'bg-[#8650CF] text-white'
                : 'bg-white dark:bg-[#1D1730] text-[#655E7A] dark:text-[#B6ACC9] border border-[#8650CF]/15 dark:border-white/10 hover:border-[#8650CF]/45'
            }`}
          >
            Non lues uniquement
          </button>
          <button
            type="button"
            onClick={() => setItems((prev) => prev.map((n) => ({ ...n, unread: false })))}
            className="min-h-[42px] px-4 rounded-full bg-[#F7F1FA] dark:bg-[#261E3D] text-xs font-semibold text-[#8650CF] dark:text-[#B994F2] hover:bg-[#8650CF] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8650CF]"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Tout marquer lu</span>
          </button>
        </div>
      </div>

      <SupabaseStatusBanner compact />

      <div className="rounded-3xl bg-white dark:bg-[#1D1730] sf-card-shadow border border-[#8650CF]/12 dark:border-white/10 divide-y divide-[#8650CF]/10 dark:divide-white/10 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center flex flex-col items-center gap-2">
            <Loader2 className="w-5 h-5 text-[#8650CF] animate-spin" />
            <p className="text-xs text-[#655E7A] dark:text-[#B6ACC9]">
              Chargement des notifications...
            </p>
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="p-8 sm:p-10 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#8650CF]/12 dark:bg-[#8650CF]/20 text-[#8650CF] dark:text-[#B994F2] flex items-center justify-center mx-auto">
              <Bell className="w-6 h-6" />
            </div>
            <p className="font-display font-bold text-base text-[#29233A] dark:text-white">
              {onlyUnread ? 'Aucune notification non lue' : 'Aucune notification pour le moment'}
            </p>
          </div>
        ) : (
          visibleItems.map((notif) => (
            <button
              key={notif.id}
              type="button"
              onClick={() => handleNotificationClick(notif.type)}
              className={`w-full text-left p-4 sm:p-5 flex items-start gap-3.5 transition-colors hover:bg-[#F7F1FA]/60 dark:hover:bg-[#261E3D]/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#8650CF] ${
                notif.unread ? 'bg-[#8650CF]/[0.04] dark:bg-[#8650CF]/10' : ''
              }`}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#F7F1FA] dark:bg-[#261E3D] flex items-center justify-center shrink-0">
                {iconForType(notif.type)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-[#29233A] dark:text-white flex items-center gap-2">
                    <span>{notif.title}</span>
                    {notif.unread && (
                      <span
                        aria-label="Non lu"
                        className="inline-block w-2 h-2 rounded-full bg-[#8650CF] dark:bg-[#B994F2] shrink-0"
                      />
                    )}
                  </h3>
                  <span className="text-[11px] text-[#655E7A] dark:text-[#B6ACC9] shrink-0 tabular-nums">
                    {notif.timeLabel}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#655E7A] dark:text-[#B6ACC9] mt-0.5 leading-relaxed">
                  {notif.description}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
