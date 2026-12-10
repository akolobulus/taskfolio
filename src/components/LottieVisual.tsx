import { useEffect, useMemo, useState } from 'react';
import { LottieState, useLottieLight } from 'lottie-react';

interface LottieVisualProps {
  animationData: Record<string, unknown>;
  label: string;
  className?: string;
  loop?: boolean;
  staticFrame?: number;
}

export function LottieVisual({
  animationData,
  label,
  className = '',
  loop = true,
  staticFrame = 120,
}: LottieVisualProps) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  // Give each mounted instance a fresh unmutated copy of the animation JSON
  const clonedData = useMemo(
    () => JSON.parse(JSON.stringify(animationData)) as Record<string, unknown>,
    [animationData]
  );

  const lottie = useLottieLight({
    src: clonedData,
    loop,
    autoplay: !reducedMotion,
    rendererSettings: {
      preserveAspectRatio: 'xMidYMid meet',
    },
  });

  const { play, pause, seek, state, error, setDisplayRef } = lottie;

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mediaQuery) return;

    const handleChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        pause();
        seek(staticFrame);
      } else {
        play();
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [play, pause, seek, staticFrame]);

  useEffect(() => {
    if (reducedMotion && state !== LottieState.loading && state !== LottieState.error) {
      pause();
      seek(staticFrame);
    }
  }, [reducedMotion, state, pause, seek, staticFrame]);

  return (
    <div role="img" aria-label={label} className={`relative overflow-hidden ${className}`}>
      <div
        ref={setDisplayRef}
        className="absolute inset-0 w-full h-full [&_svg]:w-full [&_svg]:h-full [&_svg]:block"
      />
      {(state === LottieState.error || error) && (
        <div className="absolute inset-0 flex items-center justify-center p-4">
          <svg
            viewBox="0 0 240 140"
            className="w-full h-full max-w-[240px]"
            aria-hidden="true"
          >
            <rect
              x="16"
              y="14"
              width="208"
              height="112"
              rx="10"
              fill="#FFFFFF"
              stroke="#E2E8F0"
              strokeWidth="1.5"
            />
            <rect x="34" y="34" width="16" height="16" rx="4" fill="#2563EB" />
            <path
              d="M38 42l3 3 5-5"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="62" y="38" width="120" height="8" rx="4" fill="#64748B" />
            <rect
              x="34"
              y="66"
              width="16"
              height="16"
              rx="4"
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <rect x="62" y="70" width="96" height="8" rx="4" fill="#0F172A" />
            <rect
              x="34"
              y="96"
              width="16"
              height="16"
              rx="4"
              fill="#FFFFFF"
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <rect x="62" y="100" width="108" height="8" rx="4" fill="#2563EB" opacity="0.6" />
          </svg>
        </div>
      )}
    </div>
  );
}
