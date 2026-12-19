import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  ListChecks,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { Avatar } from '../components/common/Avatar';
import {
  EventCountdownCard,
  EventCountdownInline,
} from '../components/common/EventCountdownCard';
import { ErrorState, LoadingState, UnauthorizedState } from '../components/common/StateViews';
import {
  drawService,
  eventService,
  isRealBackendEnabled,
  participantService,
  restrictionService,
} from '../services';
import type {
  ActivityItem,
  DrawStatus,
  Event,
  EventStatus,
  Participant,
  Restriction,
} from '../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatShortDate,
  isEventRegistrationClosed,
  partitionEvents,
  toDateInputValue,
} from '../utils/format';

type EventTab = 'overview' | 'participants' | 'restrictions' | 'draw' | 'settings' | 'activity';

export function EventDashboardPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const { direction } = useDirection();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<EventTab>('overview');
  const [allEvents, setAllEvents] = useState<Event[]>([]);
  const [event, setEvent] = useState<Event | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [restrictions, setRestrictions] = useState<Restriction[]>([]);
  const [drawStatus, setDrawStatus] = useState<DrawStatus | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Action states
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Invite guest form (organiser)
  const [guestName, setGuestName] = useState('');
  const [guestCity, setGuestCity] = useState('');
  const [addingGuest, setAddingGuest] = useState(false);

  // Restriction search/add
  const [searchParticipant, setSearchParticipant] = useState('');
  const [addingRestriction, setAddingRestriction] = useState(false);

  // Draw confirmation & running
  const [confirmDraw, setConfirmDraw] = useState(false);
  const [runningDraw, setRunningDraw] = useState(false);

  // Withdraw modal
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  // Settings form state
  const [setName, setSetName] = useState('');
  const [setDesc, setSetDesc] = useState('');
  const [setBudgetMin, setSetBudgetMin] = useState('');
  const [setBudget, setSetBudget] = useState('');
  const [setCurrency, setSetCurrency] = useState('INR');
  const [setExchangeDate, setSetExchangeDate] = useState('');
  const [setDeadline, setSetDeadline] = useState('');
  const [setLocation, setSetLocation] = useState('');
  const [setStatus, setSetStatus] = useState<EventStatus>('DRAFT');
  const [savingSettings, setSavingSettings] = useState(false);

  const [noEventsEmpty, setNoEventsEmpty] = useState(false);

  const flashFeedback = (msg: string) => {
    setFeedback(msg);
    setActionError(null);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNoEventsEmpty(false);
    if (!eventId) {
      try {
        const list = await eventService.getEvents();
        if (list.length > 0) {
          navigate(`/events/${list[0].id}`, { replace: true });
          return;
        }
        setNoEventsEmpty(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load events.');
      } finally {
        setLoading(false);
      }
      return;
    }
    try {
      const [ev, parts, resList, dStatus, actLog, evList] = await Promise.all([
        eventService.getEvent(eventId),
        participantService.getParticipants(eventId),
        restrictionService.getMyRestrictions(eventId),
        drawService.getDrawStatus(eventId),
        eventService.getActivityLog(eventId),
        eventService.getEvents(),
      ]);
      setEvent(ev);
      setAllEvents(evList);
      setParticipants(parts);
      setRestrictions(resList);
      setDrawStatus(dStatus);
      setActivities(actLog);

      setSetName(ev.name);
      setSetDesc(ev.description || '');
      setSetBudgetMin(ev.budgetMin !== undefined ? String(ev.budgetMin) : '');
      setSetBudget(String(ev.budget));
      setSetCurrency(ev.currency);
      setSetExchangeDate(toDateInputValue(ev.exchangeDate));
      setSetDeadline(toDateInputValue(ev.registrationDeadline));
      setSetLocation(ev.location || '');
      setSetStatus(ev.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load event.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll, user?.id]);

  const eventGroups = useMemo(() => partitionEvents(allEvents), [allEvents]);
  const switchableEvents = useMemo(
    () => [...eventGroups.upcoming, ...eventGroups.closed],
    [eventGroups]
  );
  const currentSwitchIndex = switchableEvents.findIndex((e) => e.id === event?.id);

  const handleSwitchEvent = (targetId: string) => {
    if (!targetId || targetId === eventId) return;
    navigate(`/events/${targetId}`);
  };

  const handleSwitchPrev = () => {
    if (switchableEvents.length <= 1 || currentSwitchIndex < 0) return;
    const prevIdx = (currentSwitchIndex - 1 + switchableEvents.length) % switchableEvents.length;
    navigate(`/events/${switchableEvents[prevIdx].id}`);
  };

  const handleSwitchNext = () => {
    if (switchableEvents.length <= 1 || currentSwitchIndex < 0) return;
    const nextIdx = (currentSwitchIndex + 1) % switchableEvents.length;
    navigate(`/events/${switchableEvents[nextIdx].id}`);
  };

  const switcherBtnCls =
    direction === 'atelier'
      ? 'w-9 h-9 grid place-items-center border border-[#1B2A22]/25 bg-[#FBF5E8] text-[#17402C] hover:border-[#B08A4A] cursor-pointer shrink-0 transition-colors'
      : direction === 'workshop'
      ? 'w-9 h-9 rounded-full grid place-items-center border-2 border-[#17261E] bg-[#FFF6E7] text-[#17261E] hover:bg-[#F5B940] shadow-[0_2px_0_rgba(0,0,0,0.22)] cursor-pointer shrink-0 transition-colors'
      : 'w-9 h-9 grid place-items-center border border-[#E3C07F]/40 bg-[#111C2E] text-[#F4E7CF] hover:border-[#E3C07F] cursor-pointer shrink-0 transition-colors';

  const switcherSelectCls =
    direction === 'atelier'
      ? 'h-9 px-3 border border-[#1B2A22]/25 bg-[#FBF5E8] text-[#1B2A22] text-xs font-medium min-w-0 flex-1 sm:flex-initial sm:min-w-[230px] max-w-full cursor-pointer'
      : direction === 'workshop'
      ? 'h-9 px-3.5 rounded-full border-2 border-[#17261E] bg-[#FFF6E7] text-[#17261E] text-xs font-extrabold shadow-[0_2px_0_rgba(0,0,0,0.22)] min-w-0 flex-1 sm:flex-initial sm:min-w-[230px] max-w-full cursor-pointer'
      : 'h-9 px-3 border border-[#E3C07F]/40 bg-[#111C2E] text-[#F4E7CF] text-xs font-medium min-w-0 flex-1 sm:flex-initial sm:min-w-[230px] max-w-full cursor-pointer';

  const isOrganiser = Boolean(user && event && event.organiserId === user.id);
  const registrationClosedForSharing = Boolean(event && isEventRegistrationClosed(event));

  const inviteUrl = useMemo(() => {
    if (!event?.inviteCode || registrationClosedForSharing) return '';
    return `${window.location.origin}/join/${event.inviteCode}`;
  }, [event?.inviteCode, registrationClosedForSharing]);

  const handleCopyInvite = async () => {
    if (!inviteUrl || registrationClosedForSharing) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
    } catch {
      // fallback ignore
    }
    setCopied(true);
    flashFeedback('Invitation link copied to clipboard');
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleToggleRegistration = async (closed: boolean, nextStatus?: EventStatus) => {
    if (!eventId) return;
    setActionError(null);
    try {
      await eventService.updateEvent(eventId, {
        registrationClosed: closed,
        ...(nextStatus ? { status: nextStatus } : {}),
      });
      await loadAll();
      flashFeedback(closed ? 'Registration closed for draw' : 'Registration is now open');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update registration state.');
    }
  };

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !guestName.trim()) return;
    setAddingGuest(true);
    setActionError(null);
    try {
      await participantService.inviteDemoParticipant(eventId, guestName, guestCity);
      setGuestName('');
      setGuestCity('');
      await loadAll();
      flashFeedback('Guest added to the event');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add guest.');
    } finally {
      setAddingGuest(false);
    }
  };

  const handleRemoveParticipant = async (participantId: string) => {
    if (!eventId) return;
    setActionError(null);
    try {
      await participantService.removeParticipant(eventId, participantId);
      await loadAll();
      flashFeedback('Participant removed');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not remove participant.');
    }
  };

  const handleAddRestriction = async (blockedUserId: string) => {
    if (!eventId) return;
    setAddingRestriction(true);
    setActionError(null);
    try {
      await restrictionService.addRestriction(eventId, blockedUserId);
      await loadAll();
      flashFeedback('Directed restriction saved');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add restriction.');
    } finally {
      setAddingRestriction(false);
    }
  };

  const handleRemoveRestriction = async (restrictionId: string) => {
    if (!eventId) return;
    setActionError(null);
    try {
      await restrictionService.removeRestriction(eventId, restrictionId);
      await loadAll();
      flashFeedback('Restriction removed');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove restriction.');
    }
  };

  const handleStartDraw = async () => {
    if (!eventId) return;
    setConfirmDraw(false);
    setRunningDraw(true);
    setActionError(null);
    try {
      const res = await drawService.startDraw(eventId);
      if (!res.success) {
        setActionError(res.message);
        return;
      }
      await loadAll();
      flashFeedback(res.message);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to complete the draw.');
    } finally {
      setRunningDraw(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId) return;
    if (!setName.trim()) {
      setActionError('Event name is required.');
      return;
    }
    if (new Date(setDeadline) > new Date(setExchangeDate)) {
      setActionError('Registration deadline cannot be after the exchange date.');
      return;
    }
    const maxB = Number(setBudget);
    const minB = setBudgetMin.trim() ? Number(setBudgetMin) : undefined;
    if (Number.isNaN(maxB) || maxB < 0 || (minB !== undefined && (Number.isNaN(minB) || minB < 0))) {
      setActionError('Budget values must be non-negative.');
      return;
    }
    setSavingSettings(true);
    setActionError(null);
    try {
      await eventService.updateEvent(eventId, {
        name: setName,
        description: setDesc,
        budget: maxB,
        budgetMin: minB,
        currency: setCurrency,
        exchangeDate: `${setExchangeDate}T18:00:00`,
        registrationDeadline: `${setDeadline}T18:00:00`,
        location: setLocation,
        status: setStatus,
      });
      await loadAll();
      flashFeedback('Event settings saved');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleConfirmWithdraw = async () => {
    if (!eventId) return;
    setWithdrawing(true);
    setActionError(null);
    try {
      const res = await participantService.withdrawFromEvent(eventId);
      setWithdrawModalOpen(false);
      navigate('/dashboard', { state: { notice: res.message } });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not withdraw from this event.');
      setWithdrawModalOpen(false);
    } finally {
      setWithdrawing(false);
    }
  };

  // Eligible participants to block (anyone active except current user & not already blocked)
  const blockedIds = new Set(restrictions.map((r) => r.blockedUserId));
  const eligibleToBlock = participants.filter(
    (p) =>
      p.userId !== user?.id &&
      !blockedIds.has(p.userId) &&
      p.name.toLowerCase().includes(searchParticipant.trim().toLowerCase())
  );

  // Direction-consistent styling helpers
  const mainCls =
    direction === 'atelier'
      ? 'at-main'
      : direction === 'workshop'
      ? 'ws-main'
      : 'sb-main';

  const cardCls =
    direction === 'atelier'
      ? 'at-card'
      : direction === 'workshop'
      ? 'ws-panel p-6'
      : 'sb-surface';

  const creamCardCls =
    direction === 'atelier'
      ? 'at-card-framed'
      : direction === 'workshop'
      ? 'ws-panel p-6'
      : 'letter-card !p-7';

  const primaryBtnCls =
    direction === 'atelier'
      ? 'at-btn'
      : direction === 'workshop'
      ? 'btn btn-cran'
      : 'btn btn-cream';

  const secondaryBtnCls =
    direction === 'atelier'
      ? 'at-btn-outline'
      : direction === 'workshop'
      ? 'btn btn-cream'
      : 'btn btn-ghost';

  const inputCls =
    direction === 'atelier'
      ? 'at-input'
      : direction === 'workshop'
      ? 'inp !h-10'
      : 'sb-input';

  const headingCls =
    direction === 'atelier'
      ? "font-['Playfair_Display'] font-medium"
      : direction === 'workshop'
      ? "font-['Fredoka'] font-medium"
      : "font-['Fraunces'] font-light";

  const tabs: { id: EventTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'participants', label: `Participants (${participants.length})`, icon: <Users className="w-3.5 h-3.5" /> },
    { id: 'restrictions', label: 'Restrictions', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { id: 'draw', label: 'Draw', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-3.5 h-3.5" /> },
    { id: 'activity', label: 'Activity Log', icon: <Activity className="w-3.5 h-3.5" /> },
  ];

  const getTabCls = (id: EventTab) => {
    const active = activeTab === id;
    if (direction === 'atelier') {
      return `inline-flex items-center gap-1.5 pb-2.5 text-[10.5px] uppercase tracking-[0.18em] border-b-2 transition-colors cursor-pointer bg-transparent border-t-0 border-l-0 border-r-0 ${
        active
          ? 'border-[#B08A4A] text-[#17402C] font-semibold'
          : 'border-transparent text-[#54695B] hover:text-[#17402C]'
      }`;
    }
    if (direction === 'workshop') {
      return `inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
        active
          ? 'bg-[#FBF1DC] text-[#17261E] border-[#17261E] shadow-[0_2px_0_#17261E]'
          : 'bg-transparent text-[#FFFDF7]/75 border-transparent hover:bg-white/10 hover:text-[#FFFDF7]'
      }`;
    }
    return `inline-flex items-center gap-1.5 pb-2.5 text-[10.5px] uppercase tracking-[0.18em] border-b transition-colors cursor-pointer bg-transparent border-t-0 border-l-0 border-r-0 ${
      active
        ? 'border-[#E3C07F] text-[#F4E7CF] font-semibold'
        : 'border-transparent text-[#F4E7CF]/55 hover:text-[#F4E7CF]'
    }`;
  };

  return (
    <DirectionShell activeNav="events">
      <main className={mainCls}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] opacity-75 hover:opacity-100 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All events
          </Link>

          {!loading && event && switchableEvents.length > 1 && (
            <div
              className="flex items-center gap-2 w-full sm:w-auto min-w-0"
              aria-label="Switch event"
            >
              <button
                type="button"
                onClick={handleSwitchPrev}
                className={switcherBtnCls}
                aria-label="Previous event"
                title="Previous event"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>

              <select
                value={event.id}
                onChange={(e) => handleSwitchEvent(e.target.value)}
                aria-label="Select event"
                className={switcherSelectCls}
              >
                {eventGroups.upcoming.length > 0 && eventGroups.closed.length > 0 ? (
                  <>
                    <optgroup label="Upcoming Events">
                      {eventGroups.upcoming.map((ev) => (
                        <option key={ev.id} value={ev.id} className="text-[#1B2A22] bg-[#FBF5E8]">
                          {ev.name} · {formatShortDate(ev.exchangeDate)}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Past Events">
                      {eventGroups.closed.map((ev) => (
                        <option key={ev.id} value={ev.id} className="text-[#1B2A22] bg-[#FBF5E8]">
                          {ev.name} · {formatShortDate(ev.exchangeDate)}
                        </option>
                      ))}
                    </optgroup>
                  </>
                ) : (
                  switchableEvents.map((ev) => (
                    <option key={ev.id} value={ev.id} className="text-[#1B2A22] bg-[#FBF5E8]">
                      {ev.name} · {formatShortDate(ev.exchangeDate)}
                    </option>
                  ))
                )}
              </select>

              <button
                type="button"
                onClick={handleSwitchNext}
                className={switcherBtnCls}
                aria-label="Next event"
                title="Next event"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingState message="Loading event details…" />
        ) : noEventsEmpty ? (
          <div
            className={
              direction === 'atelier'
                ? 'at-card-framed max-w-2xl mx-auto text-center py-12 my-4'
                : direction === 'workshop'
                ? 'ws-panel max-w-2xl mx-auto p-10 text-center my-4'
                : 'letter-card max-w-2xl mx-auto !py-12 !px-8 text-center my-4'
            }
          >
            <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-2">
              {direction === 'atelier'
                ? 'Atelier Commissions'
                : direction === 'workshop'
                ? 'Workshop Bench'
                : 'Your Chapters'}
            </p>
            <h1 className={`${headingCls} text-3xl sm:text-4xl m-0 mb-2`}>
              {direction === 'atelier'
                ? 'No Secret Santa commissions yet'
                : direction === 'workshop'
                ? 'No events on your bench yet'
                : 'No Secret Santa events yet'}
            </h1>
            <p className="text-sm opacity-80 max-w-md mx-auto mb-7">
              Create your own Secret Santa exchange to invite friends and family, or join an
              existing celebration using an invitation code.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to="/create-event" className={primaryBtnCls}>
                <Plus className="w-4 h-4" />
                {direction === 'atelier'
                  ? 'New commission'
                  : direction === 'workshop'
                  ? 'Wrap a new event'
                  : 'Create event'}
              </Link>
              <Link
                to="/join"
                className={
                  direction === 'storybook'
                    ? 'px-5 h-[48px] inline-flex items-center border border-[#22201A]/30 text-xs uppercase tracking-[0.18em] text-[#22201A]'
                    : secondaryBtnCls
                }
              >
                Join with a code
              </Link>
            </div>
          </div>
        ) : error || !event ? (
          <ErrorState
            title="Event unavailable"
            message={error || 'This Secret Santa event could not be found.'}
            onRetry={() => void loadAll()}
            action={
              <Link to="/dashboard" className="underline text-sm font-semibold">
                Back to dashboard
              </Link>
            }
          />
        ) : (
          <>
            {/* Event Header */}
            <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-7">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 mb-2">
                  <span className="text-[10px] uppercase tracking-[0.22em] opacity-75">
                    {formatEventStatusLabel(event.status, event.registrationClosed)}
                  </span>
                  <span className="opacity-40">·</span>
                  <span className="text-[10px] uppercase tracking-[0.22em] opacity-75">
                    {isOrganiser ? 'You are organiser' : `Organised by ${event.organiserName}`}
                  </span>
                  {activeTab !== 'overview' && (
                    <EventCountdownInline key={event.id} event={event} />
                  )}
                </div>
                <h1 className={`${headingCls} text-4xl sm:text-5xl leading-tight m-0 mb-2`}>
                  {event.name}
                </h1>
                {event.description && (
                  <p className="text-sm opacity-80 max-w-2xl m-0">{event.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link to={`/events/${event.id}/wishlist`} className={secondaryBtnCls}>
                  <ListChecks className="w-4 h-4" />
                  My wishlist
                </Link>
                {event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED' ? (
                  <Link to={`/events/${event.id}/draw`} className={primaryBtnCls}>
                    <Gift className="w-4 h-4" />
                    Reveal my parcel
                  </Link>
                ) : isOrganiser ? (
                  <button
                    type="button"
                    className={primaryBtnCls}
                    onClick={() => setActiveTab('draw')}
                  >
                    <Sparkles className="w-4 h-4" />
                    Manage draw
                  </button>
                ) : null}
              </div>
            </header>

            {/* Feedback & Error Banners */}
            {feedback && (
              <div
                role="status"
                className={`mb-5 px-4 py-3 text-xs font-semibold flex items-center gap-2 border ${
                  direction === 'workshop'
                    ? 'bg-[#FFF6E7] text-[#17261E] border-[#17261E] rounded-xl'
                    : 'bg-[#17402C] text-[#FBF5E8] border-[#B08A4A]'
                }`}
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{feedback}</span>
              </div>
            )}

            {actionError && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 text-xs font-semibold flex items-center gap-2 border border-[#9E2B33] bg-[#9E2B33]/15 text-[#9E2B33] rounded"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {/* Navigation Tabs */}
            <div
              className={`flex flex-wrap items-center gap-x-5 gap-y-2 pb-2 mb-7 border-b ${
                direction === 'workshop' ? 'border-white/15 pb-3' : 'border-current/15'
              }`}
              role="tablist"
              aria-label="Event sections"
            >
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  className={`${getTabCls(t.id)} whitespace-nowrap`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div
                className={
                  direction === 'storybook'
                    ? 'grid !grid-cols-1 lg:!grid-cols-3 !gap-8 items-start'
                    : 'grid grid-cols-1 lg:grid-cols-3 gap-8 items-start'
                }
              >
                <div className="lg:col-span-2 space-y-6">
                  <div className={cardCls}>
                    <h2 className={`${headingCls} text-xl mb-4`}>Event details</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Exchange date
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {formatShortDate(event.exchangeDate)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Gift budget
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {formatBudgetRange(event.budget, event.currency, event.budgetMin)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Registration deadline
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {formatShortDate(event.registrationDeadline)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Participants
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {event.participantCount} joined
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Location
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {event.location || 'Remote / Shared call'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] opacity-65">
                          Organiser
                        </div>
                        <div className="text-base font-semibold mt-1">
                          {event.organiserName || 'Organiser'}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 pt-5 border-t border-current/15 flex flex-wrap gap-3">
                      <Link to={`/events/${event.id}/wishlist`} className={secondaryBtnCls}>
                        Edit my wishlist
                      </Link>
                      <button
                        type="button"
                        className={secondaryBtnCls}
                        onClick={() => setActiveTab('restrictions')}
                      >
                        Manage restrictions ({restrictions.length})
                      </button>
                      {(event.status === 'DRAW_COMPLETED' ||
                        event.status === 'EXCHANGE_COMPLETED') && (
                        <Link
                          to={`/events/${event.id}/my-assignment`}
                          className={primaryBtnCls}
                        >
                          View my assignment
                        </Link>
                      )}
                      {isOrganiser && event.status === 'DRAFT' && (
                        <button
                          type="button"
                          className={primaryBtnCls}
                          onClick={() =>
                            void handleToggleRegistration(false, 'REGISTRATION_OPEN')
                          }
                        >
                          Open registration
                        </button>
                      )}
                      {!isOrganiser && event.status !== 'EXCHANGE_COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => setWithdrawModalOpen(true)}
                          className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#D72C3F] hover:underline cursor-pointer bg-transparent border-0"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Withdraw from event
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Recent Activity Summary */}
                  <div className={cardCls}>
                    <div className="flex items-center justify-between mb-4">
                      <h2 className={`${headingCls} text-xl m-0`}>Recent activity</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('activity')}
                        className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer bg-transparent border-0"
                      >
                        View full log
                      </button>
                    </div>
                    {activities.length === 0 ? (
                      <p className="text-sm opacity-70 m-0">No activity recorded yet.</p>
                    ) : (
                      <ul className="space-y-3 m-0 p-0 list-none">
                        {activities.slice(0, 4).map((act) => (
                          <li
                            key={act.id}
                            className="pb-3 border-b border-current/10 last:border-b-0 last:pb-0"
                          >
                            <div className="text-sm font-semibold">{act.title}</div>
                            <div className="text-xs opacity-75">{act.detail}</div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Event Countdown & Invite Sidebar */}
                <div className="space-y-6">
                  <EventCountdownCard key={event.id} event={event} />
                  {registrationClosedForSharing ? (
                    <aside className={creamCardCls}>
                      <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-2">
                        Registration Closed
                      </p>
                      <h3 className={`${headingCls} text-2xl m-0 mb-2`}>Invitations closed</h3>
                      <p className="text-xs opacity-75 m-0">
                        Registration for this event is closed. New participants can no longer join.
                      </p>
                    </aside>
                  ) : (
                    <aside className={creamCardCls}>
                      <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-2">
                        Invite Guests
                      </p>
                      <h3 className={`${headingCls} text-2xl m-0 mb-2`}>Share this exchange</h3>
                      <p className="text-xs opacity-75 mb-4">
                        Friends can open the invitation link or enter the code on the Join page.
                      </p>

                      {event.inviteCode && (
                        <div className="p-3.5 border border-current/20 text-center mb-4">
                          <span className="text-[10px] uppercase tracking-[0.2em] opacity-65 block">
                            Invite code
                          </span>
                          <b className="text-2xl tracking-[0.24em]">{event.inviteCode}</b>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleCopyInvite()}
                        className={
                          direction === 'atelier'
                            ? 'at-btn w-full'
                            : direction === 'workshop'
                            ? 'btn btn-cran w-full'
                            : 'btn-dark'
                        }
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? 'Link copied' : 'Copy invitation link'}
                      </button>
                    </aside>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PARTICIPANTS */}
            {activeTab === 'participants' && (
              <div
                className={
                  direction === 'storybook'
                    ? 'grid !grid-cols-1 lg:!grid-cols-3 !gap-8 items-start'
                    : 'grid grid-cols-1 lg:grid-cols-3 gap-8 items-start'
                }
              >
                <div className={`lg:col-span-2 ${cardCls}`}>
                  <div className="flex items-center justify-between mb-5">
                    <div>
                      <h2 className={`${headingCls} text-2xl m-0`}>
                        Participants ({participants.length})
                      </h2>
                      <p className="text-xs opacity-75 m-0 mt-1">
                        Gift assignments are private and never shown in the guest list.
                      </p>
                    </div>
                  </div>

                  <ul className="divide-y divide-current/15 m-0 p-0 list-none">
                    {participants.map((p) => (
                      <li
                        key={p.id}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar
                            userId={p.userId}
                            name={p.name}
                            src={p.avatarUrl}
                            className="w-10 h-10 rounded-full object-cover border border-current/25 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm truncate flex items-center gap-2">
                              <span>{p.name}</span>
                              {p.userId === user?.id && (
                                <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 border border-current/25">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-xs opacity-70">
                              {p.city || 'Joined'} · Joined {formatShortDate(p.joinedAt)}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 border ${
                              p.role === 'ORGANISER'
                                ? 'border-current/40 font-bold'
                                : 'border-current/15 opacity-75'
                            }`}
                          >
                            {p.role === 'ORGANISER' ? 'Organiser' : 'Guest'}
                          </span>
                          {isOrganiser &&
                            p.role !== 'ORGANISER' &&
                            event.status !== 'DRAW_COMPLETED' &&
                            event.status !== 'EXCHANGE_COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveParticipant(p.id)}
                                className="p-1.5 opacity-60 hover:opacity-100 text-[#D72C3F] cursor-pointer bg-transparent border-0"
                                aria-label={`Remove ${p.name}`}
                                title="Remove participant"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <aside className="space-y-6">
                  {registrationClosedForSharing ? (
                    <div className={creamCardCls}>
                      <h3 className={`${headingCls} text-xl mb-2`}>Registration closed</h3>
                      <p className="text-xs opacity-75 m-0">
                        Registration for this event is closed. New participants can no longer join.
                      </p>
                    </div>
                  ) : (
                    <div className={creamCardCls}>
                      <h3 className={`${headingCls} text-xl mb-2`}>Invitation link</h3>
                      <p className="text-xs opacity-75 mb-3">
                        Share code <b>{event.inviteCode}</b> or copy the direct link below.
                      </p>
                      <div className="text-[11px] p-2.5 border border-current/20 break-all mb-3 opacity-80">
                        {inviteUrl}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite()}
                        className={
                          direction === 'atelier'
                            ? 'at-btn w-full'
                            : direction === 'workshop'
                            ? 'btn btn-cran w-full'
                            : 'btn-dark'
                        }
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        {copied ? 'Copied!' : 'Copy link'}
                      </button>
                    </div>
                  )}

                  {!isRealBackendEnabled() &&
                    isOrganiser &&
                    !registrationClosedForSharing && (
                      <form onSubmit={(e) => void handleAddGuest(e)} className={cardCls}>
                        <h3 className={`${headingCls} text-lg mb-2 flex items-center gap-2`}>
                          <UserPlus className="w-4 h-4" />
                          Add a guest directly
                        </h3>
                        <p className="text-xs opacity-75 mb-3">
                          Quickly add someone to test the draw or group size.
                        </p>
                        <div className="space-y-2.5">
                          <input
                            className={inputCls}
                            value={guestName}
                            onChange={(e) => setGuestName(e.target.value)}
                            placeholder="Guest name *"
                            required
                          />
                          <input
                            className={inputCls}
                            value={guestCity}
                            onChange={(e) => setGuestCity(e.target.value)}
                            placeholder="City (optional)"
                          />
                          <button
                            type="submit"
                            disabled={addingGuest || !guestName.trim()}
                            className={`${secondaryBtnCls} w-full`}
                          >
                            <Plus className="w-4 h-4" />
                            {addingGuest ? 'Adding…' : 'Add guest'}
                          </button>
                        </div>
                      </form>
                    )}
                </aside>
              </div>
            )}

            {/* TAB 3: RESTRICTIONS */}
            {activeTab === 'restrictions' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div className={cardCls}>
                  <h2 className={`${headingCls} text-2xl mb-2`}>Your draw restrictions</h2>
                  <p className="text-xs opacity-80 mb-5 leading-relaxed">
                    Restrictions are <b>directed</b> and private: if you block someone, you will
                    never be assigned to buy a gift for them. It does not automatically block them
                    from drawing you, and other guests cannot see your choices.
                  </p>

                  {restrictions.length === 0 ? (
                    <div className="p-6 border border-dashed border-current/25 text-center text-sm opacity-75">
                      You have no restrictions set for this exchange.
                    </div>
                  ) : (
                    <ul className="divide-y divide-current/15 m-0 p-0 list-none">
                      {restrictions.map((r) => (
                        <li
                          key={r.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold">
                              You will not draw <b>{r.blockedUserName || 'Participant'}</b>
                            </div>
                            <div className="text-xs opacity-70">
                              Added {formatShortDate(r.createdAt)}
                            </div>
                          </div>
                          {event.status !== 'DRAW_COMPLETED' &&
                            event.status !== 'EXCHANGE_COMPLETED' && (
                              <button
                                type="button"
                                onClick={() => void handleRemoveRestriction(r.id)}
                                className="text-xs text-[#D72C3F] font-semibold hover:underline cursor-pointer bg-transparent border-0"
                              >
                                Remove
                              </button>
                            )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className={cardCls}>
                  <h3 className={`${headingCls} text-xl mb-2`}>Block someone from your draw</h3>
                  {event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED' ? (
                    <p className="text-sm opacity-75 m-0">
                      Restrictions are locked because the draw has already completed.
                    </p>
                  ) : (
                    <>
                      <p className="text-xs opacity-75 mb-3">
                        For example, a partner, sibling, or last year&apos;s recipient.
                      </p>
                      <div className="relative mb-3">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                        <input
                          className={`${inputCls} !pl-9`}
                          value={searchParticipant}
                          onChange={(e) => setSearchParticipant(e.target.value)}
                          placeholder="Search participants…"
                        />
                      </div>

                      {eligibleToBlock.length === 0 ? (
                        <p className="text-xs opacity-70 py-4 text-center">
                          No matching eligible participants left to add.
                        </p>
                      ) : (
                        <ul className="space-y-2 max-h-64 overflow-y-auto m-0 p-0 list-none">
                          {eligibleToBlock.map((p) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between p-2.5 border border-current/15"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-sm font-medium">{p.name}</span>
                                {p.city && (
                                  <span className="text-xs opacity-65">· {p.city}</span>
                                )}
                              </div>
                              <button
                                type="button"
                                disabled={addingRestriction}
                                onClick={() => void handleAddRestriction(p.userId)}
                                className="text-xs font-bold underline cursor-pointer bg-transparent border-0"
                              >
                                Add restriction
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: DRAW */}
            {activeTab === 'draw' && drawStatus && (
              <div className="max-w-2xl">
                <div className={creamCardCls}>
                  <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-2">
                    Draw Management
                  </p>

                  {event.status === 'DRAW_COMPLETED' || event.status === 'EXCHANGE_COMPLETED' ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-6 h-6 text-[#17402C]" />
                        <h2 className={`${headingCls} text-3xl m-0`}>
                          Draw completed (Version {drawStatus.drawVersion})
                        </h2>
                      </div>
                      <p className="text-sm opacity-80 m-0">
                        All {participants.length} guests have been assigned one private recipient.
                        Even as organiser, individual giver-to-recipient pairs remain sealed.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                          to={`/events/${event.id}/draw`}
                          className={
                            direction === 'atelier'
                              ? 'at-btn'
                              : direction === 'workshop'
                              ? 'btn btn-cran'
                              : 'btn-dark !w-auto px-6'
                          }
                        >
                          Open my sealed parcel
                        </Link>
                        <Link
                          to={`/events/${event.id}/my-assignment`}
                          className={
                            direction === 'atelier'
                              ? 'at-btn-outline'
                              : direction === 'workshop'
                              ? 'btn btn-cream'
                              : 'px-5 h-[46px] inline-flex items-center border border-[#22201A]/30 text-xs uppercase tracking-[0.18em]'
                          }
                        >
                          View my assignment
                        </Link>
                      </div>
                    </div>
                  ) : !isOrganiser ? (
                    <div className="space-y-3">
                      <h2 className={`${headingCls} text-2xl m-0`}>Waiting for organiser</h2>
                      <p className="text-sm opacity-80 m-0">
                        {event.organiserName} will start the Secret Santa draw once registration
                        closes. There are currently {drawStatus.readiness.participantCount} guests
                        ready.
                      </p>
                    </div>
                  ) : runningDraw ? (
                    <div className="py-8 text-center space-y-3">
                      <Sparkles className="w-8 h-8 mx-auto animate-pulse" />
                      <h2 className={`${headingCls} text-2xl m-0`}>
                        Generating private matches…
                      </h2>
                      <p className="text-xs opacity-75 m-0">
                        Checking directed restrictions and sealing one parcel per participant.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      <h2 className={`${headingCls} text-3xl m-0`}>Start the Secret Santa draw</h2>
                      <p className="text-sm opacity-80 m-0">
                        Every participant gives to one person, receives from one person, never draws
                        themselves, and never draws someone they blocked.
                      </p>

                      <div className="p-4 border border-current/20 space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>Active participants</span>
                          <b>
                            {drawStatus.readiness.participantCount} (min{' '}
                            {drawStatus.readiness.minimumParticipants})
                          </b>
                        </div>
                        <div className="flex justify-between">
                          <span>Registration status</span>
                          <b>
                            {drawStatus.readiness.registrationClosed ? 'Closed' : 'Open'}
                          </b>
                        </div>
                      </div>

                      {drawStatus.readiness.issues.length > 0 && (
                        <div className="p-4 border border-[#9E2B33]/40 bg-[#9E2B33]/10 space-y-2 text-xs">
                          <div className="font-bold uppercase tracking-wider">
                            Prerequisites before drawing
                          </div>
                          <ul className="list-disc pl-5 m-0 space-y-1">
                            {drawStatus.readiness.issues.map((iss) => (
                              <li key={iss}>{iss}</li>
                            ))}
                          </ul>
                          {!drawStatus.readiness.registrationClosed && (
                            <button
                              type="button"
                              onClick={() => void handleToggleRegistration(true)}
                              className="underline font-bold cursor-pointer bg-transparent border-0 pt-1"
                            >
                              Close registration now
                            </button>
                          )}
                        </div>
                      )}

                      {confirmDraw ? (
                        <div className="p-4 border border-current/25 space-y-3">
                          <p className="text-sm font-semibold m-0">
                            Ready to seal assignments for {drawStatus.readiness.participantCount}{' '}
                            guests?
                          </p>
                          <div className="flex gap-3">
                            <button
                              type="button"
                              onClick={() => setConfirmDraw(false)}
                              className="px-4 h-10 border border-current/30 text-xs font-bold uppercase cursor-pointer bg-transparent"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleStartDraw()}
                              className={
                                direction === 'atelier'
                                  ? 'at-btn !h-10'
                                  : direction === 'workshop'
                                  ? 'btn btn-cran !h-10'
                                  : 'btn-dark !w-auto px-6 !h-10'
                              }
                            >
                              Confirm &amp; run draw
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          {drawStatus.readiness.registrationClosed && (
                            <button
                              type="button"
                              onClick={() => void handleToggleRegistration(false)}
                              className="px-4 h-11 border border-current/30 text-xs font-bold uppercase tracking-wider cursor-pointer bg-transparent"
                            >
                              Reopen registration
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!drawStatus.readiness.canStartDraw}
                            onClick={() => setConfirmDraw(true)}
                            className={
                              direction === 'atelier'
                                ? 'at-btn'
                                : direction === 'workshop'
                                ? 'btn btn-cran'
                                : 'btn-dark !w-auto px-7'
                            }
                          >
                            Start draw
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: SETTINGS */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl">
                {!isOrganiser ? (
                  <UnauthorizedState
                    title="Organiser controls only"
                    message={`Only ${event.organiserName || 'the event organiser'} can edit event details and registration settings.`}
                  />
                ) : (
                  <form onSubmit={(e) => void handleSaveSettings(e)} className={`${cardCls} space-y-4`}>
                    <h2 className={`${headingCls} text-2xl m-0`}>Event settings</h2>

                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                        Event name *
                      </label>
                      <input
                        className={inputCls}
                        value={setName}
                        onChange={(e) => setSetName(e.target.value)}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                        Description
                      </label>
                      <textarea
                        rows={3}
                        className={`${inputCls} !h-auto py-2`}
                        value={setDesc}
                        onChange={(e) => setSetDesc(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Currency
                        </label>
                        <select
                          className={inputCls}
                          value={setCurrency}
                          onChange={(e) => setSetCurrency(e.target.value)}
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                          <option value="GBP">GBP (£)</option>
                          <option value="EUR">EUR (€)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Min budget
                        </label>
                        <input
                          type="number"
                          min="0"
                          className={inputCls}
                          value={setBudgetMin}
                          onChange={(e) => setSetBudgetMin(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Max budget *
                        </label>
                        <input
                          type="number"
                          min="0"
                          className={inputCls}
                          value={setBudget}
                          onChange={(e) => setSetBudget(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Registration deadline
                        </label>
                        <input
                          type="date"
                          className={inputCls}
                          value={setDeadline}
                          onChange={(e) => setSetDeadline(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Exchange date
                        </label>
                        <input
                          type="date"
                          className={inputCls}
                          value={setExchangeDate}
                          onChange={(e) => setSetExchangeDate(e.target.value)}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Location
                        </label>
                        <input
                          className={inputCls}
                          value={setLocation}
                          onChange={(e) => setSetLocation(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-[0.2em] opacity-70 mb-1">
                          Event status
                        </label>
                        <select
                          className={inputCls}
                          value={setStatus}
                          onChange={(e) => setSetStatus(e.target.value as EventStatus)}
                        >
                          <option value="DRAFT">Draft</option>
                          <option value="REGISTRATION_OPEN">Registration Open</option>
                          <option value="DRAW_COMPLETED" disabled={event.status !== 'DRAW_COMPLETED'}>
                            Draw Completed
                          </option>
                          <option value="EXCHANGE_COMPLETED">Exchange Completed</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button type="submit" disabled={savingSettings} className={primaryBtnCls}>
                        {savingSettings ? 'Saving…' : 'Save settings'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 6: ACTIVITY LOG */}
            {activeTab === 'activity' && (
              <div className={`max-w-3xl ${cardCls}`}>
                <h2 className={`${headingCls} text-2xl mb-1`}>Activity log</h2>
                <p className="text-xs opacity-75 mb-5">
                  Non-sensitive milestones for {event.name}. Gift assignments are never logged here.
                </p>

                {activities.length === 0 ? (
                  <p className="text-sm opacity-70 m-0">No activity recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-current/15 m-0 p-0 list-none">
                    {activities.map((a) => (
                      <li key={a.id} className="py-3.5 flex items-start justify-between gap-4">
                        <div>
                          <div className="font-semibold text-sm">{a.title}</div>
                          <div className="text-xs opacity-75 mt-0.5">{a.detail}</div>
                        </div>
                        <span className="text-[11px] opacity-60 whitespace-nowrap">
                          {formatShortDate(a.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Withdrawal Confirmation Dialog */}
            {withdrawModalOpen && (
              <div
                className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="withdraw-title"
              >
                <div className={`max-w-md w-full ${creamCardCls}`}>
                  <h2 id="withdraw-title" className={`${headingCls} text-2xl m-0 mb-2`}>
                    Leave {event.name}?
                  </h2>
                  <p className="text-sm opacity-80 mb-5">
                    {event.status === 'DRAW_COMPLETED'
                      ? 'The draw has already happened. Leaving now will trigger the service to update affected assignments and notify the impacted guests, while preserving unaffected matches where possible.'
                      : 'You will be removed from the guest list and your wishlist for this exchange will no longer be matched.'}
                  </p>
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      disabled={withdrawing}
                      onClick={() => setWithdrawModalOpen(false)}
                      className="px-4 h-10 border border-current/30 text-xs font-bold uppercase cursor-pointer bg-transparent"
                    >
                      Stay in event
                    </button>
                    <button
                      type="button"
                      disabled={withdrawing}
                      onClick={() => void handleConfirmWithdraw()}
                      className="px-5 h-10 bg-[#D72C3F] text-[#FFFDF7] text-xs font-bold uppercase tracking-wider cursor-pointer border-0 disabled:opacity-50"
                    >
                      {withdrawing ? 'Updating…' : 'Confirm withdrawal'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </DirectionShell>
  );
}
