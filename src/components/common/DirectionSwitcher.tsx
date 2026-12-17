import { useEffect, useRef, useState } from 'react';
import { Palette, RotateCcw, Users, X } from 'lucide-react';
import { DIRECTIONS, useDirection } from '../../app/providers/DirectionProvider';
import { useAuth } from '../../app/providers/AuthProvider';
import { isRealBackendEnabled } from '../../services';

export function DirectionSwitcher() {
  const { direction, setDirection } = useDirection();
  const { user, demoUsers, switchDemoUser, resetDemo } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleReset = async () => {
    setBusy(true);
    try {
      await resetDemo();
      window.location.reload();
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchUser = async (uid: string) => {
    setBusy(true);
    try {
      await switchDemoUser(uid);
      setOpen(false);
      window.location.reload();
    } finally {
      setBusy(false);
    }
  };

  const surfaceStyle =
    direction === 'atelier'
      ? 'bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] shadow-lg'
      : direction === 'workshop'
      ? 'bg-[#FBF1DC] text-[#17261E] border-[3px] border-[#17261E] shadow-[0_5px_0_rgba(0,0,0,0.32)]'
      : 'bg-[#111C2E] text-[#F4E7CF] border border-[#E3C07F]/50 shadow-2xl';

  const activePill =
    direction === 'atelier'
      ? 'bg-[#17402C] text-[#FBF5E8]'
      : direction === 'workshop'
      ? 'bg-[#D72C3F] text-[#FFFDF7] border-2 border-[#17261E]'
      : 'bg-[#F4E7CF] text-[#0A1220]';

  const inactivePill =
    direction === 'atelier'
      ? 'hover:bg-[#EDE2CB] text-[#1B2A22]'
      : direction === 'workshop'
      ? 'hover:bg-[#F1DFBC] text-[#17261E]'
      : 'hover:bg-white/10 text-[#F4E7CF]';

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2"
    >
      {open && (
        <div
          className={`w-72 rounded-xl p-3.5 text-xs ${surfaceStyle}`}
          role="dialog"
          aria-label="Direction and Demo Controls"
        >
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-current/15">
            <span className="font-semibold uppercase tracking-wider text-[10px]">
              Design Direction & Demo
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Close direction switcher"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5 mb-3">
            {DIRECTIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDirection(d.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-center justify-between cursor-pointer ${
                  direction === d.id ? activePill : inactivePill
                }`}
              >
                <div>
                  <div className="font-semibold text-[12px]">
                    {d.code} · {d.name}
                  </div>
                  <div className="text-[10px] opacity-75">{d.subtitle}</div>
                </div>
                {direction === d.id && (
                  <span className="text-[10px] uppercase tracking-wider font-bold">Active</span>
                )}
              </button>
            ))}
          </div>

          {demoUsers.length > 0 && (
            <div className="pt-2.5 border-t border-current/15 mb-2.5">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold opacity-75 mb-1.5">
                <Users className="w-3 h-3" />
                Switch Demo Account
              </div>
              <div className="grid !grid-cols-2 !gap-1.5">
                {demoUsers.slice(0, 4).map((du) => {
                  const isCurrent = user?.id === du.id;
                  return (
                    <button
                      key={du.id}
                      type="button"
                      disabled={busy || isCurrent}
                      onClick={() => void handleSwitchUser(du.id)}
                      className={`min-w-0 w-full px-2 py-1.5 rounded text-left text-[11px] truncate border border-current/20 cursor-pointer disabled:opacity-50 ${
                        isCurrent ? 'font-bold underline' : 'hover:bg-current/5'
                      }`}
                      title={`${du.name} (${du.email})`}
                    >
                      {du.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isRealBackendEnabled() && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleReset()}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded border border-current/25 text-[11px] font-semibold hover:bg-current/10 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              Reset Demo Data
            </button>
          )}
        </div>
      )}

      <div
        className={`flex items-center gap-1 rounded-full p-1 ${surfaceStyle}`}
        role="group"
        aria-label="Design direction selector"
      >
        {DIRECTIONS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDirection(d.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
              direction === d.id ? activePill : inactivePill
            }`}
            title={`${d.code} · ${d.name}`}
          >
            {d.code}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`px-2 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${inactivePill}`}
          aria-expanded={open}
          aria-label="Open theme and demo options"
        >
          <Palette className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Theme</span>
        </button>
      </div>
    </div>
  );
}
