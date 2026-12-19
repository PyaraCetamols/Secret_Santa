import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Gift, LogOut, Menu, Plus, UserCheck, X } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';
import { useAuth } from '../../app/providers/AuthProvider';
import { eventService, notificationService } from '../../services';
import type { Notification } from '../../types';
import { NotificationPopover } from '../notifications/NotificationPopover';
import { DirectionSwitcher } from '../common/DirectionSwitcher';
import { CompactFooter, FullFooter, MinimalFooter } from '../common/SiteFooters';
import { Avatar } from '../common/Avatar';
import { WorkshopAtmosphere } from '../common/WorkshopAtmosphere';

interface DirectionShellProps {
  children: React.ReactNode;
  activeNav?: 'dashboard' | 'events' | 'wishlists' | 'create';
  compact?: boolean;
  backTo?: string;
  backLabel?: string;
  revealBg?: boolean;
  footerType?: 'full' | 'minimal' | 'compact' | 'none';
}

export function DirectionShell({
  children,
  activeNav = 'dashboard',
  compact = false,
  backTo = '/dashboard',
  backLabel,
  revealBg = false,
  footerType = 'compact',
}: DirectionShellProps) {
  const { direction } = useDirection();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [fallbackEventId, setFallbackEventId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const popoverGroupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotifOpen(false);
    setAccountOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!notifOpen && !accountOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        popoverGroupRef.current &&
        !popoverGroupRef.current.contains(event.target as Node)
      ) {
        setNotifOpen(false);
        setAccountOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setAccountOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen, accountOpen]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setFallbackEventId(null);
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
      .then((evList) => {
        if (mounted) {
          const firstLive = evList.find((ev) => ev.status !== 'EXCHANGE_COMPLETED');
          setFallbackEventId(firstLive?.id ?? evList[0]?.id ?? null);
        }
      })
      .catch(() => {
        if (mounted) setFallbackEventId(null);
      });
    return () => {
      mounted = false;
    };
  }, [user, location.pathname]);

  const routeEventMatch = location.pathname.match(/^\/events\/([^/]+)/);
  const activeEventId = routeEventMatch?.[1] || fallbackEventId;
  const defaultEventPath = activeEventId ? `/events/${activeEventId}` : '/events';
  const defaultWishlistPath = activeEventId ? `/events/${activeEventId}/wishlist` : '/wishlists';
  const isLoginPage = location.pathname === '/login';
  const isSignupPage = location.pathname === '/signup';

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

  const renderFooter = () => {
    if (footerType === 'full') return <FullFooter />;
    if (footerType === 'minimal') return <MinimalFooter />;
    if (footerType === 'compact') return <CompactFooter />;
    return null;
  };

  const handleLogoKeyDown = (e: React.KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === ' ') {
      e.preventDefault();
      navigate('/');
    }
  };

  // ---- DIRECTION A: THE GIFT ATELIER ----
  if (direction === 'atelier') {
    const resolvedBackLabel = backLabel || 'Back to the atelier';
    return (
      <div className="dir-atelier flex flex-col">
        <div className="grain" aria-hidden="true" />
        {compact ? (
          <header className="mast-compact">
            <Link
              className="mark"
              to="/"
              aria-label="Go to home"
              onKeyDown={handleLogoKeyDown}
            >
              <span className="crest">S</span>
              <span className="wordmark">
                Secret Santa
                <span>Sorted</span>
              </span>
            </Link>
            {user ? (
              <Link className="back" to={backTo}>
                {resolvedBackLabel}
              </Link>
            ) : (
              <div className="flex items-center gap-4 sm:gap-6 ml-auto">
                <Link className="back whitespace-nowrap" to={backTo}>
                  {resolvedBackLabel}
                </Link>
                <div className="flex items-center gap-4 pl-4 border-l border-[#1B2A22]/15">
                  <Link
                    to="/login"
                    aria-current={isLoginPage ? 'page' : undefined}
                    className={`text-[10.5px] font-medium tracking-[0.2em] uppercase pb-1 border-b whitespace-nowrap transition-colors ${
                      isLoginPage
                        ? 'text-[#17402C] border-[#B08A4A]'
                        : 'text-[#54695B] border-transparent hover:text-[#17402C]'
                    }`}
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    aria-current={isSignupPage ? 'page' : undefined}
                    className={`text-[10.5px] font-medium tracking-[0.2em] uppercase pb-1 border-b whitespace-nowrap transition-colors ${
                      isSignupPage
                        ? 'text-[#17402C] border-[#B08A4A]'
                        : 'text-[#54695B] border-transparent hover:text-[#17402C]'
                    }`}
                  >
                    Sign up
                  </Link>
                </div>
              </div>
            )}
          </header>
        ) : (
          <>
            <header className="mast">
              <Link
                className="mark"
                to="/"
                aria-label="Go to home"
                onKeyDown={handleLogoKeyDown}
              >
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
                    to={defaultEventPath}
                  >
                    Commissions
                  </Link>
                  <Link
                    className={activeNav === 'wishlists' ? 'is-active' : ''}
                    to={defaultWishlistPath}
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

              <div className="who-wrap" ref={popoverGroupRef}>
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
                        <Avatar
                          userId={user.id}
                          name={user.name}
                          src={user.avatarUrl}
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
                <Link className="text-xs uppercase tracking-[0.2em]" to={defaultEventPath}>
                  Commissions
                </Link>
                <Link
                  className="text-xs uppercase tracking-[0.2em]"
                  to={defaultWishlistPath}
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
        <div className="flex-1 w-full">{children}</div>
        {renderFooter()}
        <DirectionSwitcher />
      </div>
    );
  }

  // ---- DIRECTION B: NORTH POLE WORKSHOP ----
  if (direction === 'workshop') {
    const resolvedBackLabel = backLabel || 'Back to Workshop';
    return (
      <div className="dir-workshop flex flex-col">
        <WorkshopAtmosphere />
        <header className="top">
          <Link
            className="logo"
            to="/"
            aria-label="Go to home"
            onKeyDown={handleLogoKeyDown}
          >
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
              <Link className={activeNav === 'events' ? 'on' : ''} to={defaultEventPath}>
                My events
              </Link>
              <Link
                className={activeNav === 'wishlists' ? 'on' : ''}
                to={defaultWishlistPath}
              >
                Wishlists
              </Link>
              <Link className={activeNav === 'create' ? 'on' : ''} to="/create-event">
                Wrap event
              </Link>
            </nav>
          )}

          <div className="right" ref={popoverGroupRef}>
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
                    <Avatar
                      userId={user.id}
                      name={user.name}
                      src={user.avatarUrl}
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
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  aria-current={isLoginPage ? 'page' : undefined}
                  className={`btn btn-cream !h-9 !px-4 !text-xs whitespace-nowrap ${
                    isLoginPage ? 'ring-2 ring-[#F5B940] ring-offset-1 ring-offset-[#0B4A34]' : ''
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  aria-current={isSignupPage ? 'page' : undefined}
                  className={`btn btn-cran !h-9 !px-4 !text-xs whitespace-nowrap ${
                    isSignupPage ? 'ring-2 ring-[#F5B940] ring-offset-1 ring-offset-[#0B4A34]' : ''
                  }`}
                >
                  Sign up
                </Link>
              </div>
            )}

          </div>
        </header>

        <div className="flex-1 w-full">{children}</div>
        {renderFooter()}
        <DirectionSwitcher />
      </div>
    );
  }

  // ---- DIRECTION C: A CHRISTMAS STORYBOOK ----
  const resolvedBackLabel = backLabel || 'Back to the evening';
  return (
    <div className={`dir-storybook flex flex-col ${revealBg ? 'is-reveal-bg' : ''}`}>
      <div className="sky" aria-hidden="true" />
      <header className="top">
        <Link
          className="logo"
          to="/"
          aria-label="Go to home"
          onKeyDown={handleLogoKeyDown}
        >
          <span className="sb-emblem" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M7 30V15C7 8.925 11.925 4 18 4C24.075 4 29 8.925 29 15V30H7Z"
                fill="#111C2E"
                stroke="#E3C07F"
                strokeWidth="1.25"
              />
              <path
                d="M5 30H31"
                stroke="#E3C07F"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <path
                d="M18 9.5L19.4 13.6L23.5 15L19.4 16.4L18 20.5L16.6 16.4L12.5 15L16.6 13.6L18 9.5Z"
                fill="#FFD79A"
              />
              <circle cx="12.5" cy="10.5" r="0.9" fill="#F4E7CF" opacity="0.75" />
              <circle cx="23.8" cy="11.2" r="0.8" fill="#F4E7CF" opacity="0.7" />
              <path
                d="M13 26L18 21.5L23 26H13Z"
                fill="#153A2B"
                stroke="#E3C07F"
                strokeWidth="0.9"
              />
            </svg>
          </span>
          <span className="sb-wordmark">
            <b>Secret Santa</b>
            <span>Sorted</span>
          </span>
        </Link>

        {compact ? (
          user ? (
            <Link
              className="ml-auto text-[10px] tracking-[0.2em] uppercase text-[#F4E7CF]/65 border-b border-[#E3C07F] pb-0.5 hover:text-[#F4E7CF] whitespace-nowrap"
              to={backTo}
            >
              {resolvedBackLabel}
            </Link>
          ) : (
            <div className="ml-auto flex items-center gap-4 sm:gap-5">
              <Link
                className="text-[10px] tracking-[0.2em] uppercase text-[#F4E7CF]/65 border-b border-[#E3C07F]/60 pb-0.5 hover:text-[#F4E7CF] whitespace-nowrap"
                to={backTo}
              >
                {resolvedBackLabel}
              </Link>
              <div className="flex items-center gap-4 pl-4 border-l border-[#F4E7CF]/15">
                <Link
                  to="/login"
                  aria-current={isLoginPage ? 'page' : undefined}
                  className={`text-[11px] uppercase tracking-[0.18em] pb-0.5 border-b whitespace-nowrap transition-colors ${
                    isLoginPage
                      ? 'text-[#F4E7CF] border-[#E3C07F]'
                      : 'text-[#E3C07F]/80 border-transparent hover:text-[#F4E7CF]'
                  }`}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  aria-current={isSignupPage ? 'page' : undefined}
                  className={`btn btn-cream !h-9 !px-4 whitespace-nowrap ${
                    isSignupPage ? 'ring-1 ring-[#E3C07F] ring-offset-2 ring-offset-[#0A1220]' : ''
                  }`}
                >
                  Sign up
                </Link>
              </div>
            </div>
          )
        ) : (
          <>
            {user && (
              <nav className="nav" aria-label="Primary navigation">
                <Link className={activeNav === 'dashboard' ? 'on' : ''} to="/dashboard">
                  Home
                </Link>
                <Link className={activeNav === 'events' ? 'on' : ''} to={defaultEventPath}>
                  Events
                </Link>
                <Link
                  className={activeNav === 'wishlists' ? 'on' : ''}
                  to={defaultWishlistPath}
                >
                  Wishlists
                </Link>
                <Link className={activeNav === 'create' ? 'on' : ''} to="/create-event">
                  New event
                </Link>
              </nav>
            )}

            <div className={`me-wrap ${user ? 'ml-auto md:ml-0' : 'ml-auto'}`} ref={popoverGroupRef}>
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
                      <Avatar
                        userId={user.id}
                        name={user.name}
                        src={user.avatarUrl}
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
                    className="text-[11px] uppercase tracking-[0.18em] text-[#E3C07F] hover:underline whitespace-nowrap"
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/signup"
                    className="btn btn-cream !h-9 !px-4 whitespace-nowrap"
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
          <Link className="text-xs uppercase tracking-[0.2em]" to={defaultEventPath}>
            Events
          </Link>
          <Link className="text-xs uppercase tracking-[0.2em]" to={defaultWishlistPath}>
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

      <div className="flex-1 w-full">{children}</div>
      {renderFooter()}
      <DirectionSwitcher />
    </div>
  );
}
