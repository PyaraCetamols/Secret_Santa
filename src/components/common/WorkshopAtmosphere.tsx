import { useEffect, useRef, useState } from 'react';

interface SnowflakeSpec {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
}

interface DroppedGiftSpec {
  id: number;
  left: string;
  delay: string;
  duration: string;
  boxColor: string;
  ribbonColor: string;
  rotate: string;
}

interface InteractiveGiftSpec {
  id: string;
  label: string;
  message: string;
  positionClass: string;
  boxClass: string;
  tilt: string;
}

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, left: '3%', size: 5, opacity: 0.45, duration: '13s', delay: '-2s', drift: '18px' },
  { id: 2, left: '8%', size: 7, opacity: 0.55, duration: '16s', delay: '-9s', drift: '-22px' },
  { id: 3, left: '14%', size: 4, opacity: 0.35, duration: '11s', delay: '-5s', drift: '14px' },
  { id: 4, left: '19%', size: 6, opacity: 0.5, duration: '15s', delay: '-12s', drift: '-16px' },
  { id: 5, left: '25%', size: 8, opacity: 0.4, duration: '18s', delay: '-4s', drift: '24px' },
  { id: 6, left: '31%', size: 5, opacity: 0.48, duration: '14s', delay: '-10s', drift: '-14px' },
  { id: 7, left: '37%', size: 4, opacity: 0.34, duration: '12s', delay: '-7s', drift: '12px' },
  { id: 8, left: '43%', size: 7, opacity: 0.52, duration: '17s', delay: '-1s', drift: '-20px' },
  { id: 9, left: '49%', size: 5, opacity: 0.38, duration: '13.5s', delay: '-8s', drift: '16px' },
  { id: 10, left: '55%', size: 6, opacity: 0.46, duration: '15.5s', delay: '-3s', drift: '-18px' },
  { id: 11, left: '61%', size: 4, opacity: 0.35, duration: '11.5s', delay: '-6s', drift: '12px' },
  { id: 12, left: '67%', size: 8, opacity: 0.48, duration: '18.5s', delay: '-14s', drift: '-22px' },
  { id: 13, left: '73%', size: 5, opacity: 0.42, duration: '14.5s', delay: '-11s', drift: '18px' },
  { id: 14, left: '79%', size: 6, opacity: 0.52, duration: '16.5s', delay: '-5s', drift: '-15px' },
  { id: 15, left: '84%', size: 4, opacity: 0.38, duration: '12.5s', delay: '-9s', drift: '14px' },
  { id: 16, left: '90%', size: 7, opacity: 0.5, duration: '15.5s', delay: '-2.5s', drift: '-19px' },
  { id: 17, left: '95%', size: 5, opacity: 0.42, duration: '13s', delay: '-7.5s', drift: '16px' },
  { id: 18, left: '11%', size: 6, opacity: 0.32, duration: '19s', delay: '-15s', drift: '20px' },
  { id: 19, left: '28%', size: 5, opacity: 0.36, duration: '14s', delay: '-13s', drift: '-12px' },
  { id: 20, left: '46%', size: 7, opacity: 0.34, duration: '17.5s', delay: '-10s', drift: '22px' },
  { id: 21, left: '64%', size: 5, opacity: 0.36, duration: '15s', delay: '-4.5s', drift: '-16px' },
  { id: 22, left: '87%', size: 6, opacity: 0.38, duration: '16s', delay: '-8.5s', drift: '15px' },
];

const DROPPED_GIFTS: DroppedGiftSpec[] = [
  {
    id: 1,
    left: '22%',
    delay: '1.8s',
    duration: '18s',
    boxColor: '#D72C3F',
    ribbonColor: '#F5B940',
    rotate: '-14deg',
  },
  {
    id: 2,
    left: '52%',
    delay: '8.4s',
    duration: '18s',
    boxColor: '#FBF1DC',
    ribbonColor: '#D72C3F',
    rotate: '12deg',
  },
  {
    id: 3,
    left: '78%',
    delay: '14.2s',
    duration: '18s',
    boxColor: '#136A4A',
    ribbonColor: '#F5B940',
    rotate: '-9deg',
  },
];

const DECORATIVE_GIFTS: InteractiveGiftSpec[] = [
  {
    id: 'gift-left',
    label: 'Open festive cranberry gift box',
    message: 'Ho ho ho!',
    positionClass: 'ws-deco-gift-left',
    boxClass: 'is-cran',
    tilt: '-6deg',
  },
  {
    id: 'gift-right-gold',
    label: 'Open festive gold gift box',
    message: 'Merry & bright!',
    positionClass: 'ws-deco-gift-right-a',
    boxClass: 'is-gold',
    tilt: '5deg',
  },
  {
    id: 'gift-right-cream',
    label: 'Open festive workshop gift box',
    message: 'Parcel magic!',
    positionClass: 'ws-deco-gift-right-b',
    boxClass: 'is-cream',
    tilt: '-4deg',
  },
];

export function WorkshopAtmosphere() {
  const [poppedIds, setPoppedIds] = useState<Record<string, boolean>>({});
  const timersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const handleGiftClick = (giftId: string) => {
    if (timersRef.current[giftId]) {
      window.clearTimeout(timersRef.current[giftId]);
    }
    setPoppedIds((prev) => ({ ...prev, [giftId]: true }));
    timersRef.current[giftId] = window.setTimeout(() => {
      setPoppedIds((prev) => ({ ...prev, [giftId]: false }));
      delete timersRef.current[giftId];
    }, 1800);
  };

  return (
    <div className="ws-atmosphere">
      {/* Falling snow */}
      <div className="ws-snow-layer" aria-hidden="true">
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            className="ws-snowflake"
            style={
              {
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
                '--ws-drift': flake.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Santa and reindeer sleigh flight */}
      <div className="ws-santa-track" aria-hidden="true">
        <div className="ws-santa-flight">
          <svg
            viewBox="0 0 360 88"
            className="ws-santa-svg"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Reins connecting sleigh to reindeer */}
            <path
              d="M95 45 C135 49, 175 43, 215 44 C250 44, 285 41, 318 40"
              stroke="rgba(245, 185, 64, 0.55)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />

            {/* Lead reindeer (Rudolph) */}
            <g transform="translate(298, 22)">
              <path
                d="M12 24 C17 20, 26 20, 32 23 L38 15 L44 15 L46 21 L41 25 L35 32 L39 45 L35 46 L31 35 L20 35 L14 46 L10 45 L15 33 L8 31 Z"
                fill="#5A3E28"
                stroke="#17261E"
                strokeWidth="1.5"
              />
              {/* Antlers */}
              <path
                d="M40 15 L37 6 M39 10 L34 8 M43 15 L46 6 M44 10 L49 8"
                stroke="#F5B940"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {/* Glowing red nose */}
              <circle cx="47" cy="19" r="3.2" fill="#D72C3F" />
              <circle cx="47" cy="19" r="6" fill="rgba(215, 44, 63, 0.35)" />
            </g>

            {/* Second reindeer */}
            <g transform="translate(232, 26)">
              <path
                d="M12 24 C17 20, 26 20, 32 23 L38 15 L44 15 L46 21 L41 25 L35 32 L39 45 L35 46 L31 35 L20 35 L14 46 L10 45 L15 33 L8 31 Z"
                fill="#6C4B32"
                stroke="#17261E"
                strokeWidth="1.5"
              />
              <path
                d="M40 15 L37 6 M39 10 L34 8 M43 15 L46 6 M44 10 L49 8"
                stroke="#F5B940"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>

            {/* Third reindeer */}
            <g transform="translate(166, 24)">
              <path
                d="M12 24 C17 20, 26 20, 32 23 L38 15 L44 15 L46 21 L41 25 L35 32 L39 45 L35 46 L31 35 L20 35 L14 46 L10 45 L15 33 L8 31 Z"
                fill="#5A3E28"
                stroke="#17261E"
                strokeWidth="1.5"
              />
              <path
                d="M40 15 L37 6 M39 10 L34 8 M43 15 L46 6 M44 10 L49 8"
                stroke="#F5B940"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </g>

            {/* Sleigh gift sack & mini parcels */}
            <ellipse cx="44" cy="40" rx="14" ry="12" fill="#0B4A34" stroke="#17261E" strokeWidth="1.6" />
            <rect x="34" y="29" width="11" height="10" rx="2" fill="#F5B940" stroke="#17261E" strokeWidth="1.4" />
            <rect x="46" y="26" width="10" height="11" rx="2" fill="#FBF1DC" stroke="#17261E" strokeWidth="1.4" />

            {/* Santa */}
            <circle cx="71" cy="31" r="7.5" fill="#FBF1DC" stroke="#17261E" strokeWidth="1.5" />
            <path d="M62 29 C65 18, 76 17, 79 26 L63 29 Z" fill="#D72C3F" stroke="#17261E" strokeWidth="1.4" />
            <circle cx="80" cy="24" r="2.8" fill="#FFFDF7" />
            <path d="M65 34 C66 42, 76 42, 78 34 Z" fill="#FFFDF7" />
            <rect x="61" y="38" width="20" height="14" rx="5" fill="#D72C3F" stroke="#17261E" strokeWidth="1.5" />

            {/* Sleigh body */}
            <path
              d="M22 44 C26 44, 30 52, 42 52 L82 52 C92 52, 98 44, 102 38 C105 34, 111 36, 109 42 C104 54, 92 61, 78 61 L35 61 C22 61, 15 52, 18 45 C19 43, 21 44, 22 44 Z"
              fill="#D72C3F"
              stroke="#17261E"
              strokeWidth="2"
            />
            {/* Gold runners */}
            <path
              d="M14 68 L94 68 C106 68, 113 62, 115 56 M34 61 L32 68 M78 61 L80 68"
              stroke="#F5B940"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>

      {/* Gifts gently dropping from Santa's flight path */}
      <div className="ws-drop-layer" aria-hidden="true">
        {DROPPED_GIFTS.map((gift) => (
          <div
            key={gift.id}
            className="ws-dropped-gift"
            style={
              {
                left: gift.left,
                animationDelay: gift.delay,
                animationDuration: gift.duration,
                '--ws-gift-rot': gift.rotate,
              } as React.CSSProperties
            }
          >
            <span
              className="ws-dropped-box"
              style={{ backgroundColor: gift.boxColor }}
            >
              <span
                className="ws-dropped-ribbon-v"
                style={{ backgroundColor: gift.ribbonColor }}
              />
              <span
                className="ws-dropped-ribbon-h"
                style={{ backgroundColor: gift.ribbonColor }}
              />
            </span>
          </div>
        ))}
      </div>

      {/* Interactive decorative gift boxes */}
      {DECORATIVE_GIFTS.map((gift) => {
        const isPopped = Boolean(poppedIds[gift.id]);
        return (
          <button
            key={gift.id}
            type="button"
            aria-label={gift.label}
            aria-pressed={isPopped}
            onClick={() => handleGiftClick(gift.id)}
            className={`ws-deco-gift ${gift.positionClass} ${gift.boxClass} ${
              isPopped ? 'is-popped' : ''
            }`}
            style={{ '--ws-tilt': gift.tilt } as React.CSSProperties}
          >
            <span className="ws-deco-sparkles" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            {isPopped && (
              <span className="ws-deco-note" aria-hidden="true">
                {gift.message}
              </span>
            )}
            <span className="ws-deco-lid" aria-hidden="true">
              <span className="ws-deco-bow" />
            </span>
            <span className="ws-deco-base" aria-hidden="true">
              <span className="ws-deco-rib-v" />
              <span className="ws-deco-rib-h" />
            </span>
          </button>
        );
      })}
    </div>
  );
}
