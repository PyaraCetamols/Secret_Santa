import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, TreePine } from 'lucide-react';
import type { EventInvitePreview, User } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatShortDate,
  isEventRegistrationClosed,
} from '../../../utils/format';

interface JoinViewProps {
  user: User | null;
  codeChars: string[];
  preview: EventInvitePreview | null;
  previewError: string | null;
  joining: boolean;
  joinedSuccess: boolean;
  joinError: string | null;
  onCodeChange: (chars: string[]) => void;
  onResetCode: () => void;
  onJoin: () => Promise<void>;
}

interface ConfettiPiece {
  id: number;
  x: string;
  y: string;
  r: string;
  color: string;
  left: string;
}

export function WorkshopJoinView({
  user,
  codeChars,
  preview,
  previewError,
  joining,
  joinedSuccess,
  joinError,
  onCodeChange,
  onResetCode,
  onJoin,
}: JoinViewProps) {
  const navigate = useNavigate();
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [shaking, setShaking] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (joinError || previewError) {
      setShaking(true);
      const t = window.setTimeout(() => setShaking(false), 450);
      return () => window.clearTimeout(t);
    }
  }, [joinError, previewError]);

  useEffect(() => {
    if (!joinedSuccess) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#F5B940', '#D72C3F', '#FFFDF7', '#3D6FB4'];
    const pieces = Array.from({ length: 26 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 260;
      return {
        id: Date.now() + i,
        x: `${(Math.cos(ang) * dist).toFixed(0)}px`,
        y: `${(Math.sin(ang) * dist + 60).toFixed(0)}px`,
        r: `${(Math.random() * 720 - 360).toFixed(0)}deg`,
        color: colors[i % colors.length],
        left: `${40 + Math.random() * 20}%`,
      };
    });
    setConfetti(pieces);
    const t = window.setTimeout(() => setConfetti([]), 1400);
    return () => window.clearTimeout(t);
  }, [joinedSuccess]);

  const handleBoxInput = (idx: number, val: string) => {
    const cleaned = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    if (cleaned.length > 1) {
      const next = [...codeChars];
      cleaned
        .slice(0, 6)
        .split('')
        .forEach((ch, offset) => {
          if (idx + offset < 6) next[idx + offset] = ch;
        });
      onCodeChange(next);
      const focusIdx = Math.min(5, idx + cleaned.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...codeChars];
    next[idx] = cleaned.slice(0, 1);
    onCodeChange(next);
    if (cleaned && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleBoxKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !codeChars[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const currentCode = codeChars.join('');
  const registrationLocked = Boolean(
    preview &&
      !preview.alreadyJoined &&
      (preview.isExpired || preview.drawCompleted || isEventRegistrationClosed(preview))
  );

  return (
    <main className="ws-main flex flex-col items-center">
      <div className="mail">
        <div className={`mail-card ${shaking ? 'shake' : ''}`}>
          <span className="mail-flap" aria-hidden="true" />
          <span className="stamp-mark" aria-hidden="true">
            <TreePine className="w-7 h-7" />
          </span>

          <div className={`mail-body ${joinedSuccess ? 'opacity-15 pointer-events-none' : ''}`}>
            <p className="font-['Caveat'] text-[20px] text-[#7A5A12] m-0 mb-1">
              {preview
                ? `${preview.organiserName} has sent you a parcel`
                : 'You have received a Secret Santa parcel'}
            </p>
            <h1 className="font-['Fredoka'] font-medium text-[36px] leading-[1.1] m-0 mb-1.5 tracking-tight">
              {preview ? preview.name : 'Enter your invitation code'}
            </h1>

            {preview && (
              <p className="flex items-center gap-2 text-[12.5px] font-bold text-[#4E5B50] m-0 mb-5">
                <img
                  alt={preview.organiserName}
                  src={
                    preview.organiserAvatarUrl ||
                    `https://i.pravatar.cc/48?u=${encodeURIComponent(preview.organiserName)}`
                  }
                  className="w-[26px] h-[26px] rounded-full object-cover border-2 border-[#17261E]"
                />
                <span>
                  Organised by {preview.organiserName}
                  {preview.location ? ` · ${preview.location}` : ''}
                </span>
              </p>
            )}

            {preview && (
              <div className="parcel-label">
                <h2 className="text-[9.5px] font-extrabold tracking-[0.2em] uppercase text-[#7A5A12] m-0 mb-2.5">
                  Parcel details
                </h2>
                <div className="parcel-fields">
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Guests
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {preview.participantCount} joined
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Budget
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {formatBudgetRange(preview.budget, preview.currency, preview.budgetMin)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Exchange
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {formatShortDate(preview.exchangeDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Gift deadline
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {formatShortDate(preview.registrationDeadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Draw
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {preview.drawCompleted ? 'Completed' : 'Not generated'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold tracking-[0.12em] uppercase text-[#17261E]/50">
                      Status
                    </div>
                    <div className="font-['Fredoka'] text-[16px] font-medium mt-0.5">
                      {preview.isExpired
                        ? 'Expired'
                        : formatEventStatusLabel(preview.status, preview.registrationClosed)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5">
              {!registrationLocked && (
                <>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11.5px] font-extrabold text-[#4E5B50]">
                      Invitation code
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHelp((v) => !v)}
                      className="text-[11px] font-extrabold text-[#D72C3F] underline bg-transparent border-0 cursor-pointer"
                    >
                      Where do I find this?
                    </button>
                  </div>

                  {showHelp && (
                    <p className="text-xs font-bold text-[#4E5B50] bg-[#FFFDF7] border-2 border-[#17261E]/20 rounded-lg p-2.5 mb-2.5">
                      Ask your event organiser for the 6-character code. Try demo codes{' '}
                      <button
                        type="button"
                        className="underline text-[#D72C3F] cursor-pointer"
                        onClick={() => onCodeChange('WINTER'.split(''))}
                      >
                        WINTER
                      </button>{' '}
                      or{' '}
                      <button
                        type="button"
                        className="underline text-[#D72C3F] cursor-pointer"
                        onClick={() => onCodeChange('8K4P2M'.split(''))}
                      >
                        8K4P2M
                      </button>
                      .
                    </p>
                  )}

                  <div className={`boxes ${joinError || previewError ? 'bad' : ''}`}>
                    {codeChars.map((ch, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          inputRefs.current[idx] = el;
                        }}
                        aria-label={`Code character ${idx + 1}`}
                        maxLength={6}
                        value={ch}
                        onChange={(e) => handleBoxInput(idx, e.target.value)}
                        onKeyDown={(e) => handleBoxKeyDown(idx, e)}
                      />
                    ))}
                  </div>
                </>
              )}

              {(joinError || previewError) && (
                <p
                  role="alert"
                  className="flex items-center gap-2 mt-2.5 p-3 rounded-xl bg-[#D72C3F]/10 border-2 border-[#D72C3F]/35 text-xs font-extrabold text-[#D72C3F] m-0"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{joinError || previewError}</span>
                </p>
              )}
            </div>

            {preview?.alreadyJoined ? (
              <div className="mt-5 space-y-2.5">
                <button
                  type="button"
                  className="btn btn-cran w-full"
                  onClick={() => navigate(`/events/${preview.eventId}`)}
                >
                  You&apos;re already in · Open event
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : registrationLocked ? (
              <button
                type="button"
                className="btn btn-cream w-full mt-4"
                onClick={onResetCode}
              >
                Try a different invitation code
              </button>
            ) : !user ? (
              <div className="mt-5 p-4 rounded-xl bg-[#FBF1DC] border-2 border-[#17261E] text-center space-y-3">
                <p className="text-xs font-extrabold text-[#17261E] m-0">
                  Sign in or create an account to accept this invitation.
                </p>
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Link
                    to={`/login?redirect=${encodeURIComponent(`/join/${currentCode}`)}`}
                    className="btn btn-cran !h-10 !px-5 !text-xs"
                  >
                    Sign in to join
                  </Link>
                  <Link
                    to={`/signup?redirect=${encodeURIComponent(`/join/${currentCode}`)}`}
                    className="btn btn-cream !h-10 !px-5 !text-xs"
                  >
                    Create account
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  disabled={joining || currentCode.length < 6}
                  className="btn btn-cran w-full mt-4"
                  onClick={() => void onJoin()}
                >
                  {joining ? 'Opening invitation…' : 'Open invitation'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-[11px] font-bold text-[#17261E]/55 text-center mt-3 mb-0">
                  You will join as {user.name}
                </p>
              </>
            )}
          </div>

          <div className="confetti" aria-hidden="true">
            {confetti.map((p) => (
              <i
                key={p.id}
                style={
                  {
                    '--x': p.x,
                    '--y': p.y,
                    '--r': p.r,
                    background: p.color,
                    left: p.left,
                    top: '40%',
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {joinedSuccess && preview && (
            <div className="absolute inset-0 grid place-items-center z-10 p-6 bg-[#FFF6E7]">
              <div className="w-[280px] text-center">
                <div className="w-[150px] h-[150px] mx-auto mb-4 rounded-full border-[5px] border-dashed border-[#D72C3F] grid place-items-center bg-[#FFF6E7] -rotate-9">
                  <div>
                    <b className="font-['Fredoka'] text-[30px] leading-none text-[#D72C3F] block">
                      You&apos;re in
                    </b>
                    <span className="text-[9px] font-extrabold tracking-[0.18em] text-[#7A5A12] mt-1.5 block uppercase">
                      {preview.name}
                    </span>
                  </div>
                </div>
                <h3 className="font-['Fredoka'] font-medium text-[26px] m-0 mb-1.5">
                  You joined as {user?.name}
                </h3>
                <p className="text-[12.5px] font-bold text-[#4E5B50] m-0 mb-4">
                  {preview.participantCount + 1} guests ·{' '}
                  {formatBudgetRange(preview.budget, preview.currency, preview.budgetMin)} ·{' '}
                  {formatShortDate(preview.exchangeDate)}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/events/${preview.eventId}`)}
                  className="btn btn-cran !h-12 !px-6"
                >
                  Go to the event
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
