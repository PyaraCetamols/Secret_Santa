import React from 'react';
import { AlertCircle, Lock, RefreshCw } from 'lucide-react';
import { useDirection } from '../../app/providers/DirectionProvider';

export function LoadingState({ message = 'Loading your Secret Santa details…' }: { message?: string }) {
  const { direction } = useDirection();
  return (
    <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
      <div
        className={`w-8 h-8 rounded-full border-2 border-t-transparent animate-spin ${
          direction === 'atelier'
            ? 'border-[#17402C]'
            : direction === 'workshop'
            ? 'border-[#F5B940]'
            : 'border-[#E3C07F]'
        }`}
      />
      <p className="text-sm opacity-75">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: React.ReactNode;
}) {
  const { direction } = useDirection();
  const boxCls =
    direction === 'atelier'
      ? 'bg-[#FBF5E8] text-[#1B2A22] border border-[#9E2B33]/40 p-8 max-w-lg mx-auto my-8'
      : direction === 'workshop'
      ? 'bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl p-8 max-w-lg mx-auto my-8 shadow-[0_6px_0_rgba(0,0,0,0.3)]'
      : 'bg-[#111C2E] text-[#F4E7CF] border border-[#A8232F]/60 p-8 max-w-lg mx-auto my-8';

  return (
    <div className={boxCls} role="alert">
      <div className="flex items-start gap-3">
        <AlertCircle
          className="w-5 h-5 shrink-0 mt-0.5"
          style={{ color: direction === 'atelier' ? '#9E2B33' : '#D72C3F' }}
        />
        <div className="space-y-2 flex-1">
          <h2 className="text-lg font-semibold m-0">{title}</h2>
          <p className="text-sm opacity-80 m-0">{message}</p>
          <div className="pt-2 flex flex-wrap gap-3">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className={
                  direction === 'atelier'
                    ? 'at-btn !h-9 !px-4'
                    : direction === 'workshop'
                    ? 'btn btn-cran !h-9 !px-4 !text-xs'
                    : 'btn btn-cream !h-9 !px-4'
                }
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Try again
              </button>
            )}
            {action}
          </div>
        </div>
      </div>
    </div>
  );
}

export function UnauthorizedState({
  title = 'Access restricted',
  message = 'You do not have permission to view this page.',
  action,
}: {
  title?: string;
  message?: string;
  action?: React.ReactNode;
}) {
  const { direction } = useDirection();
  const boxCls =
    direction === 'atelier'
      ? 'bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] p-8 max-w-lg mx-auto my-8 text-center'
      : direction === 'workshop'
      ? 'bg-[#FFF6E7] text-[#17261E] border-[3px] border-[#17261E] rounded-2xl p-8 max-w-lg mx-auto my-8 text-center shadow-[0_6px_0_rgba(0,0,0,0.3)]'
      : 'bg-[#F4E7CF] text-[#22201A] border border-[#E3C07F] p-8 max-w-lg mx-auto my-8 text-center';

  return (
    <div className={boxCls}>
      <Lock className="w-7 h-7 mx-auto mb-3 opacity-75" />
      <h2 className="text-xl font-semibold mb-2">{title}</h2>
      <p className="text-sm opacity-80 mb-5">{message}</p>
      {action}
    </div>
  );
}
