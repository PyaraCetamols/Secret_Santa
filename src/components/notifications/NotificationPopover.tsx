import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';
import type { Notification } from '../../types';

interface NotificationPopoverProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export function NotificationPopover({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onClose,
}: NotificationPopoverProps) {
  const { direction } = useDirection();
  const navigate = useNavigate();

  const panelCls =
    direction === 'atelier'
      ? 'bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] shadow-xl'
      : direction === 'workshop'
      ? 'bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl shadow-[0_8px_0_rgba(0,0,0,0.3)]'
      : 'bg-[#F4E7CF] text-[#22201A] border border-[#E3C07F] shadow-2xl';

  const handleOpen = (n: Notification) => {
    onMarkRead(n.id);
    onClose();
    if (n.eventId) {
      if (n.type === 'ASSIGNMENT_UPDATE' || n.type === 'DRAW') {
        navigate(`/events/${n.eventId}/draw`);
      } else {
        navigate(`/events/${n.eventId}`);
      }
    }
  };

  return (
    <div
      className={`absolute right-0 top-12 w-80 sm:w-96 z-40 p-4 ${panelCls}`}
      role="dialog"
      aria-label="Notifications"
    >
      <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-current/15">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Bell className="w-4 h-4" />
          <span>Notifications</span>
        </div>
        <div className="flex items-center gap-2">
          {notifications.some((n) => !n.read) && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-[11px] font-semibold opacity-75 hover:opacity-100 flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Close notifications"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {notifications.length === 0 ? (
        <p className="text-xs opacity-70 py-6 text-center">No notifications right now.</p>
      ) : (
        <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {notifications.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => handleOpen(n)}
                className={`w-full text-left p-2.5 transition-colors border border-current/10 cursor-pointer ${
                  direction === 'workshop' ? 'rounded-xl' : ''
                } ${n.read ? 'opacity-65 hover:opacity-100' : 'bg-current/5 font-medium hover:bg-current/10'}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold leading-snug">{n.title}</span>
                  {!n.read && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0 mt-1"
                      style={{
                        background:
                          direction === 'workshop'
                            ? '#D72C3F'
                            : direction === 'atelier'
                            ? '#9E2B33'
                            : '#A8232F',
                      }}
                    />
                  )}
                </div>
                <p className="text-[11.5px] opacity-80 mt-1 leading-relaxed">{n.message}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
