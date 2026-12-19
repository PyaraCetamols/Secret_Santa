import { useState } from 'react';
import { getChristmasAvatar, isPlaceholderAvatar } from '../../utils/avatars';

interface AvatarProps {
  src?: string | null;
  userId?: string;
  name: string;
  className?: string;
  alt?: string;
}

/**
 * Renders a user's valid profile picture, or deterministically falls back to
 * a cohesive Christmas-themed illustration when missing, blank-placeholder, or failed.
 */
export function Avatar({ src, userId, name, className, alt }: AvatarProps) {
  const seed = userId?.trim() || name.trim() || 'secret-santa-guest';
  const fallback = getChristmasAvatar(seed).src;
  const trimmedSrc = src?.trim() || '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const shouldUseFallback =
    isPlaceholderAvatar(trimmedSrc) || failedSrc === trimmedSrc;
  const effectiveSrc = shouldUseFallback ? fallback : trimmedSrc;

  return (
    <img
      src={effectiveSrc}
      alt={alt ?? name}
      className={className}
      onError={() => {
        if (effectiveSrc !== fallback) {
          setFailedSrc(trimmedSrc);
        }
      }}
    />
  );
}
