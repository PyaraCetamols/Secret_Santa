import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { EventInvitePreview, User } from '../../../types';
import {
  formatBudgetRange,
  formatEventStatusLabel,
  formatNumberWord,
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

export function StorybookJoinView({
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
  const code = codeChars.join('');
  const registrationLocked = Boolean(
    preview &&
      !preview.alreadyJoined &&
      (preview.isExpired || preview.drawCompleted || isEventRegistrationClosed(preview))
  );

  return (
    <main className="sb-main flex flex-col items-center">
      <div className="w-full max-w-xl mt-6">
        <div className="letter-card !p-10">
          <span className="seal" aria-hidden="true">
            SS
          </span>
          <p className="k">An invitation</p>
          <img
            src="/assets/invite-envelope.svg"
            alt="Illustrated invitation envelope with evergreen wax seal"
            className="w-24 sm:w-28 h-auto mx-auto mb-3 block select-none pointer-events-none"
          />

          {joinedSuccess && preview ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-9 h-9 text-[#153A2B] mx-auto" />
              <h1 className="font-['Fraunces'] text-4xl font-light m-0">
                You&apos;ve joined {preview.name}
              </h1>
              <p className="text-sm text-[#6E6A5C] m-0">
                Your place is reserved alongside {preview.participantCount} other guests.
              </p>
              <button
                type="button"
                className="btn-dark"
                onClick={() => navigate(`/events/${preview.eventId}`)}
              >
                Enter the event
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-['Fraunces'] text-4xl font-light text-center m-0 mb-1">
                {preview ? preview.name : 'Open an invitation'}
              </h1>
              <p className="lmeta">
                {preview
                  ? `${formatShortDate(preview.exchangeDate)}${
                      preview.location ? ` · ${preview.location}` : ''
                    } · Hosted by ${preview.organiserName}`
                  : 'Enter your six-character invitation code'}
              </p>

              <div className="rule" />

              {!registrationLocked && (
                <div className="mb-6">
                  <label className="block text-[9.5px] tracking-[0.22em] uppercase text-[#6E6A5C] text-center mb-2">
                    Invitation code
                  </label>
                  <input
                    className="sb-input-light text-center tracking-[0.35em] font-semibold uppercase text-lg"
                    maxLength={6}
                    value={code}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
                      onCodeChange(Array.from({ length: 6 }, (_, i) => clean[i] || ''));
                    }}
                    placeholder="6-character code"
                  />
                  <div className="flex justify-center gap-4 mt-2 text-[10px] tracking-[0.16em] uppercase text-[#6E6A5C]">
                    <span>Demo codes:</span>
                    <button
                      type="button"
                      className="underline cursor-pointer"
                      onClick={() => onCodeChange('WINTER'.split(''))}
                    >
                      WINTER
                    </button>
                    <button
                      type="button"
                      className="underline cursor-pointer"
                      onClick={() => onCodeChange('8K4P2M'.split(''))}
                    >
                      8K4P2M
                    </button>
                  </div>
                </div>
              )}

              {preview && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 mb-6 border-y border-[#22201A]/15 text-center">
                  <div>
                    <div className="text-[9px] tracking-[0.2em] uppercase text-[#6E6A5C]">
                      Guests
                    </div>
                    <div className="font-['Fraunces'] text-base mt-0.5">
                      {formatNumberWord(preview.participantCount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] tracking-[0.2em] uppercase text-[#6E6A5C]">
                      Budget
                    </div>
                    <div className="font-['Fraunces'] text-base mt-0.5">
                      {formatBudgetRange(preview.budget, preview.currency, preview.budgetMin)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] tracking-[0.2em] uppercase text-[#6E6A5C]">
                      Deadline
                    </div>
                    <div className="font-['Fraunces'] text-base mt-0.5">
                      {formatShortDate(preview.registrationDeadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] tracking-[0.2em] uppercase text-[#6E6A5C]">
                      Status
                    </div>
                    <div className="font-['Fraunces'] text-base mt-0.5">
                      {preview.isExpired
                        ? 'Expired'
                        : formatEventStatusLabel(preview.status, preview.registrationClosed)}
                    </div>
                  </div>
                </div>
              )}

              {(joinError || previewError) && (
                <div className="flex items-center gap-2 p-3 mb-4 border border-[#A8232F]/40 bg-[#A8232F]/10 text-[#A8232F] text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{joinError || previewError}</span>
                </div>
              )}

              {preview?.alreadyJoined ? (
                <button
                  type="button"
                  className="btn-dark flex items-center justify-center gap-2"
                  onClick={() => navigate(`/events/${preview.eventId}`)}
                >
                  Already joined · Open event
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : registrationLocked ? (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={onResetCode}
                    className="px-5 h-[46px] inline-flex items-center border border-[#22201A]/30 text-[10.5px] uppercase tracking-[0.2em] bg-transparent cursor-pointer"
                  >
                    Try a different invitation code
                  </button>
                </div>
              ) : !user ? (
                <div className="text-center space-y-3">
                  <p className="text-xs text-[#6E6A5C] m-0">
                    Sign in or create an account to join this winter exchange.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link
                      to={`/login?redirect=${encodeURIComponent(`/join/${code}`)}`}
                      className="btn-dark !w-auto px-6 inline-flex items-center"
                    >
                      Sign in
                    </Link>
                    <Link
                      to={`/signup?redirect=${encodeURIComponent(`/join/${code}`)}`}
                      className="px-5 h-[46px] inline-flex items-center border border-[#22201A]/30 text-[10.5px] uppercase tracking-[0.2em]"
                    >
                      Create account
                    </Link>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={joining || code.length < 6}
                  onClick={() => void onJoin()}
                  className="btn-dark"
                >
                  {joining ? 'Joining…' : 'Accept invitation'}
                </button>
              )}

              {preview && (
                <p className="hand">
                  {formatNumberWord(preview.participantCount).toLowerCase()} of us so far
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
