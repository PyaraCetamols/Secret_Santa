import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, X } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';

type PolicyDoc = 'privacy' | 'terms' | null;

function PolicyModal({ doc, onClose }: { doc: PolicyDoc; onClose: () => void }) {
  const { direction } = useDirection();
  if (!doc) return null;

  const panelCls =
    direction === 'atelier'
      ? 'bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] shadow-xl'
      : direction === 'workshop'
      ? 'bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl shadow-[0_10px_0_rgba(0,0,0,0.32)]'
      : 'bg-[#F4E7CF] text-[#22201A] border border-[#E3C07F] shadow-2xl';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="policy-modal-title"
      onClick={onClose}
    >
      <div
        className={`max-w-md w-full p-6 ${panelCls}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-current/15">
          <h2 id="policy-modal-title" className="text-lg font-semibold m-0">
            {doc === 'privacy' ? 'Privacy Policy' : 'Terms of Use'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer bg-transparent border-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {doc === 'privacy' ? (
          <div className="space-y-2.5 text-xs leading-relaxed opacity-85">
            <p className="m-0">
              Secret Santa, Sorted is designed to keep every gift assignment private. Only you can
              reveal who you are gifting, and your assigned recipient is never told who is viewing
              their wishlist.
            </p>
            <p className="m-0">
              Your directed draw restrictions are private to your account and are used solely by
              the matching service when generating the exchange.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs leading-relaxed opacity-85">
            <p className="m-0">
              By joining or organising an exchange on Secret Santa, Sorted, you agree to respect
              your group&apos;s agreed budget, exchange deadline, and participant privacy.
            </p>
            <p className="m-0">
              If a participant withdraws after a draw has completed, the service may update
              affected assignments while preserving unaffected matches where possible.
            </p>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold border border-current/30 hover:bg-current/10 cursor-pointer bg-transparent"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function FullFooter() {
  const { direction } = useDirection();
  const [policyDoc, setPolicyDoc] = useState<PolicyDoc>(null);

  const containerMax =
    direction === 'atelier'
      ? 'max-w-[1440px] mx-auto px-5 md:px-16 pb-10'
      : direction === 'workshop'
      ? 'max-w-[1400px] mx-auto px-4 md:px-10 pb-10'
      : 'max-w-[1440px] mx-auto px-5 md:px-14 pb-10';

  const borderCls =
    direction === 'atelier'
      ? 'border-t border-[#1B2A22]/25 text-[#54695B]'
      : direction === 'workshop'
      ? 'border-t border-[#FFFDF7]/15 text-[#FFFDF7]/75'
      : 'border-t border-[#F4E7CF]/15 text-[#F4E7CF]/70';

  const linkCls =
    direction === 'atelier'
      ? 'hover:text-[#17402C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B08A4A] transition-colors'
      : direction === 'workshop'
      ? 'hover:text-[#F5B940] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B940] transition-colors'
      : 'hover:text-[#E3C07F] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E3C07F] transition-colors';

  return (
    <>
      <footer className={`mt-auto w-full relative z-10 ${containerMax}`}>
        <div className={`pt-8 flex flex-col gap-6 ${borderCls}`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              {direction === 'atelier' ? (
                <div className="flex items-center gap-3">
                  <span className="crest !w-7 !h-7 !text-sm">S</span>
                  <span className="font-['Playfair_Display'] font-semibold text-[#1B2A22] text-base">
                    Secret Santa, Sorted
                  </span>
                </div>
              ) : direction === 'workshop' ? (
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#FBF1DC] text-[#D72C3F] grid place-items-center">
                    <Gift className="w-4 h-4" />
                  </span>
                  <b className="font-['Fredoka'] text-base text-[#FFFDF7]">Secret Santa, Sorted</b>
                </div>
              ) : (
                <div className="flex items-baseline gap-2.5">
                  <b className="font-['Fraunces'] font-normal text-lg text-[#F4E7CF]">
                    Secret Santa
                  </b>
                  <span className="text-[8.5px] font-bold tracking-[0.34em] uppercase text-[#E3C07F]">
                    Sorted
                  </span>
                </div>
              )}
              <p className="text-xs opacity-80 mt-2 mb-0">
                Making Christmas gifting a little more magical.
              </p>
            </div>

            <nav
              aria-label="Footer navigation"
              className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${
                direction === 'workshop'
                  ? 'text-xs font-bold'
                  : 'text-[10.5px] uppercase tracking-[0.18em]'
              }`}
            >
              <a href="#about" className={linkCls}>
                About
              </a>
              <a href="#how-it-works" className={linkCls}>
                How It Works
              </a>
              <button
                type="button"
                onClick={() => setPolicyDoc('privacy')}
                className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer uppercase tracking-inherit font-inherit text-inherit`}
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setPolicyDoc('terms')}
                className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer uppercase tracking-inherit font-inherit text-inherit`}
              >
                Terms
              </button>
              <Link to="/login" className={linkCls}>
                Sign In
              </Link>
              <Link to="/signup" className={linkCls}>
                Sign Up
              </Link>
            </nav>
          </div>

          <div className="pt-4 border-t border-current/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] opacity-75">
            <p className="m-0">© 2026 Secret Santa, Sorted. All rights reserved.</p>
          </div>
        </div>
      </footer>
      <PolicyModal doc={policyDoc} onClose={() => setPolicyDoc(null)} />
    </>
  );
}

export function MinimalFooter() {
  const { direction } = useDirection();
  const [policyDoc, setPolicyDoc] = useState<PolicyDoc>(null);

  const toneCls =
    direction === 'atelier'
      ? 'text-[#54695B]'
      : direction === 'workshop'
      ? 'text-[#FFFDF7]/65'
      : 'text-[#F4E7CF]/55';

  const linkCls =
    direction === 'atelier'
      ? 'hover:text-[#17402C] underline-offset-4 hover:underline'
      : direction === 'workshop'
      ? 'hover:text-[#F5B940] underline-offset-4 hover:underline'
      : 'hover:text-[#E3C07F] underline-offset-4 hover:underline';

  return (
    <>
      <footer className={`mt-auto w-full py-5 px-5 relative z-10 text-[11px] ${toneCls}`}>
        <div className="max-w-md mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          <span>© 2026 Secret Santa, Sorted.</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPolicyDoc('privacy')}
            className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit`}
          >
            Privacy Policy
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setPolicyDoc('terms')}
            className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit`}
          >
            Terms
          </button>
        </div>
      </footer>
      <PolicyModal doc={policyDoc} onClose={() => setPolicyDoc(null)} />
    </>
  );
}

export function CompactFooter() {
  const { direction } = useDirection();
  const [policyDoc, setPolicyDoc] = useState<PolicyDoc>(null);

  const containerCls =
    direction === 'atelier'
      ? 'max-w-[1440px] mx-auto px-5 md:px-16 pb-6 text-[#54695B]'
      : direction === 'workshop'
      ? 'max-w-[1400px] mx-auto px-4 md:px-10 pb-6 text-[#FFFDF7]/65'
      : 'max-w-[1440px] mx-auto px-5 md:px-14 pb-6 text-[#F4E7CF]/60';

  const borderCls =
    direction === 'atelier'
      ? 'border-t border-[#1B2A22]/15'
      : direction === 'workshop'
      ? 'border-t border-[#FFFDF7]/12'
      : 'border-t border-[#F4E7CF]/12';

  const linkCls =
    direction === 'atelier'
      ? 'hover:text-[#17402C]'
      : direction === 'workshop'
      ? 'hover:text-[#F5B940]'
      : 'hover:text-[#E3C07F]';

  return (
    <>
      <footer className={`mt-auto w-full relative z-10 ${containerCls}`}>
        <div
          className={`pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] ${borderCls}`}
        >
          <div className="flex items-center gap-2">
            <span
              className={
                direction === 'atelier'
                  ? "font-['Playfair_Display'] font-semibold text-[#1B2A22]"
                  : direction === 'workshop'
                  ? "font-['Fredoka'] font-medium text-[#FFFDF7]/90"
                  : "font-['Fraunces'] font-normal text-[#F4E7CF]/85"
              }
            >
              Secret Santa, Sorted
            </span>
          </div>

          <nav aria-label="Footer legal links" className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setPolicyDoc('privacy')}
              className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setPolicyDoc('terms')}
              className={`${linkCls} bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit`}
            >
              Terms
            </button>
            <span>© 2026 Secret Santa, Sorted.</span>
          </nav>
        </div>
      </footer>
      <PolicyModal doc={policyDoc} onClose={() => setPolicyDoc(null)} />
    </>
  );
}
