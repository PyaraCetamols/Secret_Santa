import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { DesignDirection } from '../../types';

const STORAGE_KEY = 'sss_design_direction';

interface DirectionMeta {
  id: DesignDirection;
  code: 'A' | 'B' | 'C';
  name: string;
  subtitle: string;
}

export const DIRECTIONS: DirectionMeta[] = [
  {
    id: 'atelier',
    code: 'A',
    name: 'The Gift Atelier',
    subtitle: 'Editorial ivory paper & wax seal',
  },
  {
    id: 'workshop',
    code: 'B',
    name: 'North Pole Workshop',
    subtitle: 'Festive green parcels & pinboard',
  },
  {
    id: 'storybook',
    code: 'C',
    name: 'A Christmas Storybook',
    subtitle: 'Midnight blue winter & candlelight',
  },
];

interface DirectionContextValue {
  direction: DesignDirection;
  setDirection: (dir: DesignDirection) => void;
  meta: DirectionMeta;
}

const DirectionContext = createContext<DirectionContextValue | null>(null);

function resolveInitialDirection(): DesignDirection {
  try {
    const params = new URLSearchParams(window.location.search);
    const qp = params.get('direction') || params.get('theme');
    if (qp === 'atelier' || qp === 'workshop' || qp === 'storybook') {
      return qp;
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'atelier' || stored === 'workshop' || stored === 'storybook') {
      return stored;
    }
  } catch {
    // ignore
  }
  return 'atelier';
}

export function DirectionProvider({ children }: { children: React.ReactNode }) {
  const [direction, setDirectionState] = useState<DesignDirection>(resolveInitialDirection);

  const setDirection = useCallback((dir: DesignDirection) => {
    setDirectionState(dir);
    try {
      localStorage.setItem(STORAGE_KEY, dir);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-direction', direction);
  }, [direction]);

  const meta = DIRECTIONS.find((d) => d.id === direction) ?? DIRECTIONS[0];

  return (
    <DirectionContext.Provider value={{ direction, setDirection, meta }}>
      {children}
    </DirectionContext.Provider>
  );
}

export function useDirection(): DirectionContextValue {
  const ctx = useContext(DirectionContext);
  if (!ctx) throw new Error('useDirection must be used inside DirectionProvider');
  return ctx;
}
