import React, { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';

interface WishlistButtonProps {
  inWishlist: boolean;
  onToggle: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
  title?: string;
  disabled?: boolean;
  className?: string;
}

const SPARKLES: ReadonlyArray<{ sx: string; sy: string; delay: string }> = [
  { sx: '0px', sy: '-25px', delay: '0ms' },
  { sx: '22px', sy: '-12px', delay: '25ms' },
  { sx: '22px', sy: '12px', delay: '50ms' },
  { sx: '0px', sy: '25px', delay: '15ms' },
  { sx: '-22px', sy: '12px', delay: '40ms' },
  { sx: '-22px', sy: '-12px', delay: '20ms' },
];

/**
 * Circular frosted-ivory wishlist toggle with a 44x44 accessible hit target
 * and champagne-gold bloom, ripple ring, and radial sparkle celebration.
 */
export const WishlistButton: React.FC<WishlistButtonProps> = ({
  inWishlist,
  onToggle,
  ariaLabel,
  title,
  disabled = false,
  className = '',
}) => {
  const [animPhase, setAnimPhase] = useState<'add' | 'remove' | null>(null);
  const prevWishlistRef = useRef(inWishlist);
  const pendingClickRef = useRef(false);

  useEffect(() => {
    const prev = prevWishlistRef.current;
    prevWishlistRef.current = inWishlist;

    if (!pendingClickRef.current || prev === inWishlist) {
      return;
    }
    pendingClickRef.current = false;

    const nextPhase = inWishlist ? 'add' : 'remove';
    setAnimPhase(nextPhase);
    const timer = window.setTimeout(
      () => setAnimPhase(null),
      nextPhase === 'add' ? 680 : 300
    );
    return () => window.clearTimeout(timer);
  }, [inWishlist]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    pendingClickRef.current = true;
    onToggle(e);
  };

  const resolvedLabel =
    ariaLabel ?? (inWishlist ? 'Remove from wishlist' : 'Add to wishlist');
  const resolvedTitle =
    title ?? (inWishlist ? 'Remove from wishlist' : 'Add to wishlist');

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-pressed={inWishlist}
      aria-label={resolvedLabel}
      title={resolvedTitle}
      className={`wishlist-orb-btn group/wish ${inWishlist ? 'is-active' : ''} ${
        animPhase === 'add' ? 'is-adding' : animPhase === 'remove' ? 'is-removing' : ''
      } ${className}`}
    >
      {animPhase === 'add' && (
        <span className="wishlist-orb-burst" aria-hidden="true">
          <span className="wishlist-orb-ring" />
          {SPARKLES.map((sp, idx) => (
            <span
              key={idx}
              className="wishlist-orb-sparkle"
              style={
                {
                  '--sx': sp.sx,
                  '--sy': sp.sy,
                  animationDelay: sp.delay,
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      )}

      <span className="wishlist-orb-surface" aria-hidden="true">
        <Heart className="wishlist-heart-icon" strokeWidth={1.8} />
      </span>
    </button>
  );
};
