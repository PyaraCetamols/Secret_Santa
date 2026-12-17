import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { WorkshopJoinView } from '../components/events/join/WorkshopJoinView';
import { AtelierJoinView } from '../components/events/join/AtelierJoinView';
import { StorybookJoinView } from '../components/events/join/StorybookJoinView';
import { eventService } from '../services';
import type { EventInvitePreview } from '../types';

function toCodeArray(raw?: string): string[] {
  const clean = (raw || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  return Array.from({ length: 6 }, (_, i) => clean[i] || '');
}

function getClosedRegistrationMessage(preview: EventInvitePreview): string | null {
  if (preview.alreadyJoined) return null;
  if (
    preview.status === 'DRAW_COMPLETED' ||
    (preview.drawCompleted && preview.status !== 'EXCHANGE_COMPLETED')
  ) {
    return 'The Secret Santa draw has already been completed. Registration for this event is now closed.';
  }
  const exchangeTime = new Date(preview.exchangeDate).getTime();
  if (preview.isExpired) {
    return 'This invitation has expired.';
  }
  if (preview.registrationClosed || (!Number.isNaN(exchangeTime) && Date.now() > exchangeTime)) {
    return 'Registration for this event is closed. New participants can no longer join.';
  }
  return null;
}

export function JoinEventPage() {
  const { inviteCode } = useParams<{ inviteCode?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { direction } = useDirection();

  const [codeChars, setCodeChars] = useState<string[]>(() => toCodeArray(inviteCode));
  const [preview, setPreview] = useState<EventInvitePreview | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinedSuccess, setJoinedSuccess] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    setCodeChars(toCodeArray(inviteCode));
    setJoinedSuccess(false);
    setJoinError(null);
  }, [inviteCode]);

  const code = codeChars.join('');

  useEffect(() => {
    let active = true;
    setJoinError(null);
    if (code.length < 6) {
      setPreview(null);
      setPreviewError(null);
      return;
    }
    eventService
      .previewInvite(code)
      .then((res) => {
        if (!active) return;
        setPreview(res);
        setPreviewError(getClosedRegistrationMessage(res));
      })
      .catch((err) => {
        if (!active) return;
        setPreview(null);
        setPreviewError(
          err instanceof Error ? err.message : 'That code does not match an active invitation.'
        );
      });
    return () => {
      active = false;
    };
  }, [code, user?.id]);

  const handleJoin = async () => {
    if (preview && getClosedRegistrationMessage(preview)) {
      setPreviewError(getClosedRegistrationMessage(preview));
      return;
    }
    setJoining(true);
    setJoinError(null);
    try {
      await eventService.joinEvent(code);
      setJoinedSuccess(true);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Unable to join this event.');
    } finally {
      setJoining(false);
    }
  };

  const handleResetCode = () => {
    setCodeChars(toCodeArray(''));
    setPreview(null);
    setPreviewError(null);
    setJoinError(null);
    if (inviteCode) {
      navigate('/join', { replace: true });
    }
  };

  return (
    <DirectionShell compact backTo={user ? '/dashboard' : '/login'}>
      {direction === 'workshop' ? (
        <WorkshopJoinView
          user={user}
          codeChars={codeChars}
          preview={preview}
          previewError={previewError}
          joining={joining}
          joinedSuccess={joinedSuccess}
          joinError={joinError}
          onCodeChange={setCodeChars}
          onResetCode={handleResetCode}
          onJoin={handleJoin}
        />
      ) : direction === 'atelier' ? (
        <AtelierJoinView
          user={user}
          codeChars={codeChars}
          preview={preview}
          previewError={previewError}
          joining={joining}
          joinedSuccess={joinedSuccess}
          joinError={joinError}
          onCodeChange={setCodeChars}
          onResetCode={handleResetCode}
          onJoin={handleJoin}
        />
      ) : (
        <StorybookJoinView
          user={user}
          codeChars={codeChars}
          preview={preview}
          previewError={previewError}
          joining={joining}
          joinedSuccess={joinedSuccess}
          joinError={joinError}
          onCodeChange={setCodeChars}
          onResetCode={handleResetCode}
          onJoin={handleJoin}
        />
      )}
    </DirectionShell>
  );
}
