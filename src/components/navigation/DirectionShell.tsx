import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Gift, LogOut, Menu, Plus, UserCheck, X } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';
import { useAuth } from '../../app/providers/AuthProvider';
import { eventService, notificationService } from '../../services';
import type { Notification } from '../../types';
import { NotificationPopover } from '../notifications/NotificationPopover';
import { DirectionSwitcher } from '../common/DirectionSwitcher';

interface DirectionShellProps {
  children: React.ReactNode;
  activeNav?: 'dashboard' | 'events' | 'wishlists' | 'create';
  compact?: boolean;
  backTo?: string;
  backLabel?: string;
  revealBg?: boolean;
}

export function DirectionShell({
  children,
  activeNav = 'dashboard',
  compact = false,
  backTo = '/dashboard',
  backLabel,
  revealBg = false,
}: DirectionShellProps) {
  const { direction } = useDirection();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [defaultEventId, setDefaultEventId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setNotifOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setDefaultEventId(null);
      return;
    }
    let mounted = true;
    notificationService
      .getNotifications()
      .then((list) => {
        if (mounted) setNotifications(list);
      })
      .catch(() => {
        // ignore if unauthenticated
      });
    eventService
      .getEvents()
      .then((list) => {
        if (mounted) setDefaultEventId(list[0]?.id ?? null);
      })
      .catch(() => {
        // ignore if unauthenticated
      });
    return () => {
      mounted = false;
    };
  }, [user, location.pathname]);

  const routeEventMatch = location.pathname.match(/^\/events\/([^/]+)/);
  const activeEventId = routeEventMatch ? decodeURIComponent(routeEventMatch[1]) : defaultEventId;
  const eventsNavPath = activeEventId ? `/events/${activeEventId}` : '/dashboard';
  const wishlistsNavPath = activeEventId ? `/events/${activeEventId}/wishlist` : '/dashboard';

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    await notificationService.markAsRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await notificationService.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const firstName = user?.name.split(' ')[0] || 'Guest';

  // ---- DIRECTION A: THE GIFT ATELIER ----
  if (direction === 'atelier') {
    const resolvedBackLabel = backLabel || 'Back to the atelier';
    return (
      <div className="dir-atelier">
        <div className="grain" aria-hidden="true" />
        {compact ? (
          <header className="mast-compact">
            <Link className="mark" to={user ? '/dashboard' : '/login'}>
              <span className="crest">S</span>
              <span className="wordmark">
                Secret Santa
                <span>Sorted</span>
              </span>
            </Link>
            <Link className="back" to={backTo}>
              {resolvedBackLabel}
            </Link>
          </header>
        ) : (
          <>
            <header className="mast">
              <Link className="mark" to={user ? '/dashboard' : '/login'}>
                <span className="crest">S</span>
                <span className="wordmark">
                  Secret Santa
                  <span>Sorted</span>
                </span>
              </Link>

              {user && (
                <nav className="nav" aria-label="Primary navigation">
                  <Link className={activeNav === 'dashboard' ? 'is-active' : ''} to="/dashboard">
                    Atelier
                  </Link>
                  <Link
                    className={activeNav === 'events' ? 'is-active' : ''}
                    to={eventsNavPath}
                  >
                    Commissions
                  </Link>
                  <Link
                    className={activeNav === 'wishlists' ? 'is-active' : ''}
                    to={wishlistsNavPath}
                  >
                    Wishlists
                  </Link>
                  <Link
                    className={activeNav === 'create' ? 'is-active' : ''}
                    to="/create-event"
                  >
                    New event
                  </Link>
                </nav>
              )}

              <div className="who-wrap">
                {user ? (
                  <>
                    <div className="relative">
                      <button
                        type="button"
                        className="bell-btn"
                        aria-label={`Notifications (${unreadCount} unread)`}
                        onClick={() => {
                          setNotifOpen((v) => !v);
                          setAccountOpen(false);
                        }}
                      >
                        <Bell className="w-4 h-4" />
                        {unreadCount > 0 && <span className="bell-dot" />}
                      </button>
                      {notifOpen && (
                        <NotificationPopover
                          notifications={notifications}
                          onMarkRead={(id) => void handleMarkRead(id)}
                          onMarkAllRead={() => void handleMarkAllRead()}
                          onClose={() => setNotifOpen(false)}
                        />
                      )}
                    </div>

                    <div className="relative">
                      <button
                        type="button"
                        className="who"
                        onClick={() => {
                          setAccountOpen((v) => !v);
                          setNotifOpen(false);
                        }}
                        aria-expanded={accountOpen}
                      >
                        <img
                          alt={user.name}
                          src={user.avatarUrl || `https://i.pravatar.cc/80?u=${user.id}`}
                        />
                        <span className="hand">{firstName}</span>
                      </button>

                      {accountOpen && (
                        <div className="absolute right-0 top-12 w-60 bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] shadow-xl p-4 z-40">
                          <div className="pb-2.5 mb-2.5 border-b border-[#1B2A22]/15">
                            <p className="font-semibold text-sm m-0">{user.name}</p>
                            <p className="text-xs text-[#54695B] m-0 truncate">{user.email}</p>
                          </div>
                          <div className="space-y-1.5">
                            <Link
                              to="/create-event"
                              className="flex items-center gap-2 text-xs py-1.5 hover:text-[#17402C]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              New commission
                            </Link>
                            <Link
                              to="/join"
                              className="flex items-center gap-2 text-xs py-1.5 hover:text-[#17402C]"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Join with invite code
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleLogout()}
                              className="w-full flex items-center gap-2 text-xs py-1.5 text-[#9E2B33] hover:underline cursor-pointer text-left"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              Sign out
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-4">
                    <Link className="gold-link" to="/login">
                      Sign in
                    </Link>
                    <Link className="gold-link" to="/signup">
                      Create account
                    </Link>
                  </div>
                )}

                {user && (
                  <button
                    type="button"
                    className="mobile-menu-btn p-1.5 border border-[#1B2A22]/20 bg-[#FBF5E8] text-[#17402C]"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    aria-label="Toggle navigation menu"
                  >
                    {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </header>
            <div className="rule2" aria-hidden="true" />
            {mobileMenuOpen && user && (
              <nav
                className="md:hidden mx-5 mt-3 p-4 bg-[#FBF5E8] border border-[#B08A4A] flex flex-col gap-3"
                aria-label="Mobile navigation"
              >
                <Link className="text-xs uppercase tracking-[0.2em]" to="/dashboard">
                  Atelier
                </Link>
                <Link className="text-xs uppercase tracking-[0.2em]" to={eventsNavPath}>
                  Commissions
                </Link>
                <Link
                  className="text-xs uppercase tracking-[0.2em]"
                  to={wishlistsNavPath}
                >
                  Wishlists
                </Link>
                <Link className="text-xs uppercase tracking-[0.2em]" to="/create-event">
                  New event
                </Link>
                <Link className="text-xs uppercase tracking-[0.2em]" to="/join">
                  Join with code
                </Link>
              </nav>
            )}
          </>
        )}
        {children}
        <DirectionSwitcher />
      </div>
    );
  }

  // ---- DIRECTION B: NORTH POLE WORKSHOP ----
  if (direction === 'workshop') {
    const resolvedBackLabel = backLabel || 'Back to Workshop';
    return (
      <div className="dir-workshop">
        <div className="wall" aria-hidden="true" />
        <header className="top">
          <Link className="logo" to={user ? '/dashboard' : '/login'}>
            <span className="tile">
              <Gift className="w-5 h-5" />
            </span>
            <span>
              <b>Secret Santa</b>
              <span className="sub">Sorted</span>
            </span>
          </Link>

          {!compact && user && (
            <nav className="nav" aria-label="Primary navigation">
              <Link className={activeNav === 'dashboard' ? 'on' : ''} to="/dashboard">
                Workshop
              </Link>
              <Link className={activeNav === 'events' ? 'on' : ''} to={eventsNavPath}>
                My events
              </Link>
              <Link
                className={activeNav === 'wishlists' ? 'on' : ''}
                to={wishlistsNavPath}
              >
                Wishlists
              </Link>
              <Link className={activeNav === 'create' ? 'on' : ''} to="/create-event">
                Wrap event
              </Link>
            </nav>
          )}

          <div className="right">
            {compact && (
              <Link
                to={backTo}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFFDF7]/80 border-2 border-[#FFFDF7]/25 rounded-full h-9 px-3.5 hover:border-[#F5B940] hover:text-[#F5B940]"
              >
                ← {resolvedBackLabel}
              </Link>
            )}

            {user ? (
              <>
                {!compact && (
                  <div className="relative">
                    <button
                      type="button"
                      className="iconbtn"
                      aria-label={`Notifications (${unreadCount} unread)`}
                      onClick={() => {
                        setNotifOpen((v) => !v);
                        setAccountOpen(false);
                      }}
                    >
                      <Bell className="w-4 h-4" />
                      {unreadCount > 0 && <i className="dot" />}
                    </button>
                    {notifOpen && (
                      <NotificationPopover
                        notifications={notifications}
                        onMarkRead={(id) => void handleMarkRead(id)}
                        onMarkAllRead={() => void handleMarkAllRead()}
                        onClose={() => setNotifOpen(false)}
                      />
                    )}
                  </div>
                )}

                <div className="relative">
                  <button
                    type="button"
                    className="me"
                    onClick={() => {
                      setAccountOpen((v) => !v);
                      setNotifOpen(false);
                    }}
                    aria-expanded={accountOpen}
                  >
                    <img
                      alt={user.name}
                      src={user.avatarUrl || `https://i.pravatar.cc/80?u=${user.id}`}
                    />
                    <span>{firstName}</span>
                  </button>

                  {accountOpen && (
                    <div className="absolute right-0 top-12 w-60 bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl shadow-[0_8px_0_rgba(0,0,0,0.3)] p-4 z-40">
                      <div className="pb-2.5 mb-2.5 border-b-2 border-dashed border-[#17261E]/20">
                        <p className="font-bold text-sm m-0">{user.name}</p>
                        <p className="text-xs text-[#4E5B50] m-0 truncate">{user.email}</p>
                      </div>
                      <div className="space-y-1.5 font-bold text-xs">
                        <Link
                          to="/create-event"
                          className="flex items-center gap-2 py-1.5 hover:text-[#D72C3F]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Wrap a new event
                        </Link>
                        <Link
                          to="/join"
                          className="flex items-center gap-2 py-1.5 hover:text-[#D72C3F]"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Join with a code
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleLogout()}
                          className="w-full flex items-center gap-2 py-1.5 text-[#D72C3F] hover:underline cursor-pointer text-left"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="btn btn-cream !h-9 !px-4 !text-xs"
                >
                  Sign in
                </Link>
              </div>
            )}

            {!compact && user && (
              <button
                type="button"
                className="mobile-menu-btn iconbtn"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            )}
          </div>
        </header>

        {mobileMenuOpen && user && (
          <nav
            className="md:hidden mx-4 mt-3 p-4 bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl flex flex-col gap-2 font-extrabold text-sm relative z-30"
            aria-label="Mobile navigation"
          >
            <Link to="/dashboard">Workshop</Link>
            <Link to={eventsNavPath}>My events</Link>
            <Link to={wishlistsNavPath}>Wishlists</Link>
            <Link to="/create-event">Wrap a new event</Link>
            <Link to="/join">Join with a code</Link>
          </nav>
        )}

        {children}
        <DirectionSwitcher />
      </div>
    );
  }

  // ---- DIRECTION C: A CHRISTMAS STORYBOOK ----
  const resolvedBackLabel = backLabel || 'Back to the evening';
  return (
    <div className={`dir-storybook ${revealBg ? 'is-reveal-bg' : ''}`}>
      <div className="sky" aria-hidden="true" />
      <header className="top">
        <Link className="logo" to={user ? '/dashboard' : '/login'}>
          <b>Secret Santa</b>
          <span>Sorted</span>
        </Link>

        {compact ? (
          <Link
            className="ml-auto text-[10px] tracking-[0.2em] uppercase text-[#F4E7CF]/65 border-b border-[#E3C07F] pb-0.5 hover:text-[#F4E7CF]"
            to={backTo}
          >
            {resolvedBackLabel}
          </Link>
        ) : (
          <>
            {user && (
              <nav className="nav" aria-label="Primary navigation">
                <Link className={activeNav === 'dashboard' ? 'on' : ''} to="/dashboard">
                  Home
                </Link>
                <Link className={activeNav === 'events' ? 'on' : ''} to={eventsNavPath}>
                  Events
                </Link>
                <Link
                  className={activeNav === 'wishlists' ? 'on' : ''}
                  to={wishlistsNavPath}
                >
                  Wishlists
                </Link>
                <Link className={activeNav === 'create' ? 'on' : ''} to="/create-event">
                  New event
                </Link>
              </nav>
            )}

            <div className="me-wrap ml-auto md:ml-0">
              {user ? (
                <>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen((v) => !v);
                        setAccountOpen(false);
                      }}
                      className="relative p-1.5 text-[#F4E7CF]/70 hover:text-[#E3C07F] cursor-pointer"
                      aria-label={`Notifications (${unreadCount} unread)`}
                    >
                      <Bell className="w-4 h-4" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#A8232F]" />
                      )}
                    </button>
                    {notifOpen && (
                      <NotificationPopover
                        notifications={notifications}
                        onMarkRead={(id) => void handleMarkRead(id)}
                        onMarkAllRead={() => void handleMarkAllRead()}
                        onClose={() => setNotifOpen(false)}
                      />
                    )}
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      className="me"
                      onClick={() => {
                        setAccountOpen((v) => !v);
                        setNotifOpen(false);
                      }}
                      aria-expanded={accountOpen}
                    >
                      <img
                        alt={user.name}
                        src={user.avatarUrl || `https://i.pravatar.cc/80?u=${user.id}`}
                      />
                      <span>{user.name}</span>
                    </button>
                    {accountOpen && (
                      <div className="absolute right-0 top-12 w-60 bg-[#F4E7CF] text-[#22201A] border border-[#E3C07F] shadow-2xl p-4 z-40">
                        <div className="pb-2.5 mb-2.5 border-b border-[#22201A]/15">
                          <p className="font-semibold text-sm m-0">{user.name}</p>
                          <p className="text-xs text-[#6E6A5C] m-0 truncate">{user.email}</p>
                        </div>
                        <div className="space-y-1.5 text-xs">
                          <Link
                            to="/create-event"
                            className="flex items-center gap-2 py-1.5 hover:text-[#153A2B]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Begin a new exchange
                          </Link>
                          <Link
                            to="/join"
                            className="flex items-center gap-2 py-1.5 hover:text-[#153A2B]"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Join with a code
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleLogout()}
                            className="w-full flex items-center gap-2 py-1.5 text-[#A8232F] hover:underline cursor-pointer text-left"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign out
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-4">
                  <Link
                    to="/login"
                    className="text-[11px] uppercase tracking-[0.18em] text-[#E3C07F] hover:underline"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="btn btn-cream !h-9 !px-4"
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {user && (
                <button
                  type="button"
                  className="mobile-menu-btn p-1.5 text-[#F4E7CF]/80 border border-[#F4E7CF]/20"
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  aria-label="Toggle navigation menu"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              )}
            </div>
          </>
        )}
      </header>

      {mobileMenuOpen && !compact && user && (
        <nav
          className="md:hidden mx-5 mt-3 p-4 bg-[#111C2E] border border-[#E3C07F]/40 flex flex-col gap-3 relative z-30"
          aria-label="Mobile navigation"
        >
          <Link className="text-xs uppercase tracking-[0.2em]" to="/dashboard">
            Home
          </Link>
          <Link className="text-xs uppercase tracking-[0.2em]" to={eventsNavPath}>
            Events
          </Link>
          <Link className="text-xs uppercase tracking-[0.2em]" to={wishlistsNavPath}>
            Wishlists
          </Link>
          <Link className="text-xs uppercase tracking-[0.2em]" to="/create-event">
            New event
          </Link>
          <Link className="text-xs uppercase tracking-[0.2em]" to="/join">
            Join with a code
          </Link>
        </nav>
      )}

      {children}
      <DirectionSwitcher />
    </div>
  );
}
