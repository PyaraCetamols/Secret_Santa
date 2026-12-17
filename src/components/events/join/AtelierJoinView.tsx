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

export function AtelierJoinView({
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
    <main className="at-main flex flex-col items-center">
      <div className="w-full max-w-xl mt-4">
        <div className="ticket !text-left !p-10">
          <span className="seal" aria-hidden="true">
            SS
          </span>
          <p className="k text-center">Invitation</p>
          <img
            src="/assets/invite-envelope.svg"
            alt="Illustrated invitation envelope with evergreen wax seal"
            className="w-24 sm:w-28 h-auto mx-auto mb-3 block select-none pointer-events-none"
          />

          {joinedSuccess && preview ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-9 h-9 text-[#17402C] mx-auto" />
              <h1 className="font-['Playfair_Display'] text-4xl font-medium m-0">
                Welcome to {preview.name}
              </h1>
              <p className="text-sm text-[#54695B] m-0">
                You are now registered as {user?.name}. Next, write your gift ledger and set any
                restrictions before the draw.
              </p>
              <button
                type="button"
                className="at-btn mt-2"
                onClick={() => navigate(`/events/${preview.eventId}`)}
              >
                Open commission
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              <h1 className="font-['Playfair_Display'] text-4xl font-medium text-center m-0 mb-2">
                {preview ? preview.name : 'Open an invitation'}
              </h1>
              <p className="tmeta mb-6">
                {preview ? (
                  <>
                    <span>Hosted by {preview.organiserName}</span>
                    {preview.location && (
                      <>
                        <span className="d" />
                        <span>{preview.location}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span>Enter the six-character code from your organiser</span>
                )}
              </p>

              {!registrationLocked && (
                <div className="mb-6">
                  <label className="at-label text-center">Invitation code</label>
                  <input
                    className="at-input text-center tracking-[0.35em] font-semibold uppercase text-lg"
                    maxLength={6}
                    value={code}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
                      const padded = Array.from({ length: 6 }, (_, i) => clean[i] || '');
                      onCodeChange(padded);
                    }}
                    placeholder="8K4P2M"
                  />
                  <div className="flex justify-center gap-4 mt-2 text-[10px] tracking-[0.16em] uppercase text-[#54695B]">
                    <span>Try:</span>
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
                <div className="border-t border-b border-[#1B2A22]/15 py-5 mb-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#54695B]">
                      Guests
                    </div>
                    <div className="font-['Playfair_Display'] text-lg mt-1">
                      {formatNumberWord(preview.participantCount)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#54695B]">
                      Budget
                    </div>
                    <div className="font-['Playfair_Display'] text-lg mt-1">
                      {formatBudgetRange(preview.budget, preview.currency, preview.budgetMin)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#54695B]">
                      Exchange
                    </div>
                    <div className="font-['Playfair_Display'] text-lg mt-1">
                      {formatShortDate(preview.exchangeDate)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9.5px] tracking-[0.2em] uppercase text-[#54695B]">
                      Status
                    </div>
                    <div className="font-['Playfair_Display'] text-lg mt-1">
                      {preview.isExpired
                        ? 'Expired'
                        : formatEventStatusLabel(preview.status, preview.registrationClosed)}
                    </div>
                  </div>
                </div>
              )}

              {(joinError || previewError) && (
                <div className="flex items-center gap-2 p-3 mb-5 border border-[#9E2B33]/40 bg-[#9E2B33]/10 text-[#9E2B33] text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{joinError || previewError}</span>
                </div>
              )}

              <div className="text-center">
                {preview?.alreadyJoined ? (
                  <button
                    type="button"
                    className="at-btn"
                    onClick={() => navigate(`/events/${preview.eventId}`)}
                  >
                    Already joined · Open commission
                  </button>
                ) : registrationLocked ? (
                  <button
                    type="button"
                    className="at-btn-outline"
                    onClick={onResetCode}
                  >
                    Try a different invitation code
                  </button>
                ) : !user ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#54695B] m-0">
                      Sign in or create an account to join this Secret Santa.
                    </p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <Link
                        className="at-btn"
                        to={`/login?redirect=${encodeURIComponent(`/join/${code}`)}`}
                      >
                        Sign in
                      </Link>
                      <Link
                        className="at-btn-outline"
                        to={`/signup?redirect=${encodeURIComponent(`/join/${code}`)}`}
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
                    className="at-btn"
                  >
                    {joining ? 'Joining…' : 'Accept invitation'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
