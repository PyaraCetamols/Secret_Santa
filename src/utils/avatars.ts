export interface ChristmasAvatar {
  id: string;
  src: string;
  label: string;
}

export const DEFAULT_AVATAR_PLACEHOLDER = '/assets/default-avatar.jpg';

export const CHRISTMAS_AVATARS: readonly ChristmasAvatar[] = [
  { id: 'santa', src: '/assets/avatars/santa.svg', label: 'Santa Claus' },
  { id: 'reindeer', src: '/assets/avatars/reindeer.svg', label: 'Friendly Reindeer' },
  { id: 'snowman', src: '/assets/avatars/snowman.svg', label: 'Cheerful Snowman' },
  { id: 'snowflake', src: '/assets/avatars/snowflake.svg', label: 'Crystalline Snowflake' },
  { id: 'penguin', src: '/assets/avatars/penguin.svg', label: 'Winter Penguin' },
  { id: 'gingerbread', src: '/assets/avatars/gingerbread.svg', label: 'Gingerbread Friend' },
  { id: 'gift-box', src: '/assets/avatars/gift-box.svg', label: 'Festive Gift Box' },
  { id: 'polar-bear', src: '/assets/avatars/polar-bear.svg', label: 'Cozy Polar Bear' },
  { id: 'robin', src: '/assets/avatars/robin.svg', label: 'Winter Robin' },
  { id: 'pine-tree', src: '/assets/avatars/pine-tree.svg', label: 'Christmas Tree' },
  { id: 'snowy-owl', src: '/assets/avatars/snowy-owl.svg', label: 'Snowy Owl' },
  { id: 'hot-cocoa', src: '/assets/avatars/hot-cocoa.svg', label: 'Hot Cocoa Mug' },
] as const;

/**
 * Deterministic 32-bit FNV-1a hash so the same user always receives
 * the same Christmas avatar across renders, refreshes, and pages.
 */
function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function isPlaceholderAvatar(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed === DEFAULT_AVATAR_PLACEHOLDER) return true;
  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.pathname === DEFAULT_AVATAR_PLACEHOLDER) return true;
  } catch {
    // Non-URL relative strings fall through as provided
  }
  return false;
}

export function getChristmasAvatar(seed: string): ChristmasAvatar {
  const normalized = (seed || 'secret-santa-guest').trim().toLowerCase();
  const idx = hashSeed(normalized) % CHRISTMAS_AVATARS.length;
  return CHRISTMAS_AVATARS[idx];
}

export function resolveAvatarUrl(
  avatarUrl: string | undefined | null,
  seed: string
): string {
  if (!isPlaceholderAvatar(avatarUrl)) {
    return avatarUrl!.trim();
  }
  return getChristmasAvatar(seed).src;
}
