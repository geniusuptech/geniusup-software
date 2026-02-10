import React, { useState, useEffect, useMemo } from 'react';
import { Bell, X, Check, Mail, MessageSquare, ClipboardList, AlertCircle } from 'lucide-react';
import {
    getGlobalNotifications,
    subscribeToNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications
} from '../../utils/globalState';
import { GeniusNotification } from '../../types';

export const NotificationPanel: React.FC<{
    role?: 'student' | 'partner' | 'coordinator';
    currentUserId?: string;
    onNavigate?: (link: string) => void
}> = ({ role, currentUserId, onNavigate }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [allNotifications, setAllNotifications] = useState<GeniusNotification[]>(getGlobalNotifications());

    const notifications = useMemo(() => {
        if (!role) return allNotifications;
        return allNotifications.filter(n => {
            // Must match role
            if (n.targetRole !== role) return false;

            // If notification has a specific target user, it MUST match
            if (n.targetUserId) {
                const isMatch = n.targetUserId === currentUserId;
                return isMatch;
            }

            // If NO targetUserId, it's a broadcast to the role (e.g. Coordinator alerts)
            // BUT if it's a student/partner specific alert type, we might want to be careful.
            // For now, allow role-broadcasts if no specific target.
            return true;
        });
    }, [allNotifications, role, currentUserId]);

    const unreadCount = notifications.filter(n => !n.isRead).length;

    useEffect(() => {
        const unsubscribe = subscribeToNotifications((updated) => setAllNotifications(updated));
        return () => unsubscribe();
    }, []);

    const handleToggle = () => setIsOpen(!isOpen);

    const getTypeIcon = (type: GeniusNotification['type']) => {
        switch (type) {
            case 'message': return <MessageSquare size={16} className="text-blue-500" />;
            case 'request': return <ClipboardList size={16} className="text-amber-500" />;
            case 'assignment': return <Check size={16} className="text-green-500" />;
            default: return <AlertCircle size={16} className="text-gray-500" />;
        }
    };

    return (
        <div className="relative">
            <button
                onClick={handleToggle}
                className="relative p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all active:scale-95"
            >
                <Bell size={22} />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div
                        className="fixed inset-0 z-[190]"
                        onClick={() => setIsOpen(false)}
                    />
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-[200] overflow-hidden animate-in slide-in-from-top-2 duration-200">
                        <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                            <h3 className="font-bold text-gray-900">Notifications</h3>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => markAllNotificationsRead()}
                                    className="text-[10px] font-bold text-blue-600 hover:underline uppercase tracking-wider"
                                >
                                    Mark all as read
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1 hover:bg-gray-200 rounded-lg text-gray-400 transition-colors"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="max-h-[400px] overflow-y-auto">
                            {notifications.length > 0 ? (
                                <div className="divide-y divide-gray-50">
                                    {notifications.map((notif) => (
                                        <div
                                            key={notif.id}
                                            onClick={() => {
                                                markNotificationRead(notif.id);
                                                if (notif.link && onNavigate) {
                                                    onNavigate(notif.link);
                                                } else if (notif.link) {
                                                    window.location.hash = notif.link;
                                                }
                                                setIsOpen(false);
                                            }}
                                            className={`p-4 hover:bg-blue-50/50 cursor-pointer transition-colors flex gap-3 ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                                        >
                                            <div className="mt-1 shrink-0">
                                                {getTypeIcon(notif.type)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start gap-2">
                                                    <p className={`text-sm leading-tight truncate ${!notif.isRead ? 'font-bold text-gray-900' : 'text-gray-600'}`}>
                                                        {notif.title}
                                                    </p>
                                                    <span className="text-[10px] text-gray-400 whitespace-nowrap mt-0.5">{notif.timestamp}</span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                                                    {notif.message}
                                                </p>
                                            </div>
                                            {!notif.isRead && (
                                                <div className="mt-2 shrink-0">
                                                    <div className="w-2 h-2 bg-blue-600 rounded-full shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="p-8 text-center">
                                    <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                                        <Bell size={20} className="text-gray-300" />
                                    </div>
                                    <p className="text-sm text-gray-400 italic">No notifications yet.</p>
                                </div>
                            )}
                        </div>

                        <div className="p-3 bg-gray-50 border-t border-gray-100 text-center">
                            <button
                                onClick={() => {
                                    clearAllNotifications();
                                    setIsOpen(false);
                                }}
                                className="text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors uppercase tracking-widest"
                            >
                                Clear all history
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
