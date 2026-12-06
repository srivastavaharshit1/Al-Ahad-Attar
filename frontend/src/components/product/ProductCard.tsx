import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Sparkles } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../hooks/useCart';
import { useWishlist } from '../../hooks/useWishlist';
import { formatPrice } from '../../utils/formatPrice';
import { getImageUrl } from '../../utils/getImageUrl';
import { usePromotions } from '../../context/PromotionContext';
import { getPromoBadge } from '../../utils/promotionHelpers';
import { StarRating } from '../common/StarRating';
import { WishlistButton } from '../common/WishlistButton';
import { BottleSelectionModal } from './BottleSelectionModal';
import { resolveProductImage } from '../../utils/productUtils';
import { sanitizeText } from '../../utils/textUtils';

interface ProductCardProps {
  product: Product;
  defaultType?: string;
  primaryActionLabel?: string;
  onAfterAddToCart?: (variantId: number) => void;
  onWishlistToggle?: (variantId: number) => void;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  defaultType,
  primaryActionLabel,
  onAfterAddToCart,
  onWishlistToggle,
}) => {
  const navigate = useNavigate();
  const [showBottleModal, setShowBottleModal] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  // For Product details (ProductResponse)
  const defaultVariant = product.variants && product.variants.length > 0 ? product.variants[0] : null;

  // The backend summary image (thumbnail) is the primary source of truth.
  let selectedImage = (product as any).thumbnail;

  // Local fallback (only triggers if we are passed a detailed Product without a thumbnail)
  if (!selectedImage && product.images && product.images.length > 0) {
    selectedImage = resolveProductImage(product.images, defaultType);
  }
  if (!selectedImage && defaultVariant?.imageUrl) {
    selectedImage = defaultVariant.imageUrl;
  }

  const image = selectedImage || '';
  const secondaryImage = product.images && product.images.length > 1
    ? (typeof product.images[1] === 'string' ? (product.images[1] as string) : (product.images[1] as any)?.imageUrl || null)
    : null;

  // ── Preferred-size resolution ─────────────────────────────────────────────
  // For Attar products: prefer the 6ml variant.  For Perfume products: prefer 60ml.
  // Falls back safely to the existing defaultVariant / defaultVariantSize when
  // the preferred size does not exist for this particular product.
  const categoryType: string | undefined =
    (product as any).categoryType ?? product.category?.type;
  const isAttar = defaultType === 'attar' || categoryType === 'ATTAR' || categoryType === 'ATTARS';
  const isPerfume = defaultType === 'perfume' || categoryType === 'PERFUME' || categoryType === 'PERFUMES';
  const preferredSize = isAttar ? '6ml' : isPerfume ? '60ml' : null;

  // Determine which price and size to show on the card.
  // When using a ProductSummary (gallery), availableSizes + availablePrices are parallel arrays.
  const summaryAvailableSizes: string[] = (product as any).availableSizes ?? [];
  const summaryAvailablePrices: number[] = (product as any).availablePrices ?? [];

  let cardPrice: number;
  let cardSize: string;
  let cardVariantId: number | undefined;

  if (
    preferredSize &&
    summaryAvailableSizes.length > 0 &&
    summaryAvailablePrices.length === summaryAvailableSizes.length
  ) {
    const preferredIdx = summaryAvailableSizes.findIndex(s => s.toLowerCase() === preferredSize);
    if (preferredIdx !== -1) {
      // Preferred size exists — use its price and size label.
      cardPrice = summaryAvailablePrices[preferredIdx];
      cardSize = summaryAvailableSizes[preferredIdx];
      // The defaultVariantId refers to the cheapest; if the preferred size is different we
      // can only use what the summary exposes.  Cart will be added with the existing
      // defaultVariantId (unchanged), which means the card quick-add cart item still uses
      // the backend-selected default.  The size label and price are purely display changes.
      cardVariantId = defaultVariant?.id ?? (product as any).defaultVariantId;
    } else {
      // Preferred size not found — fall back to existing behavior.
      cardPrice = defaultVariant?.price ?? (product as any).minimumPrice ?? 0;
      cardSize = defaultVariant?.size ?? (product as any).defaultVariantSize ?? '';
      cardVariantId = defaultVariant?.id ?? (product as any).defaultVariantId;
    }
  } else if (defaultVariant) {
    // Detailed Product passed (has full variant list) — use firstVariant.
    cardPrice = defaultVariant.price;
    cardSize = defaultVariant.size;
    cardVariantId = defaultVariant.id;
  } else {
    cardPrice = (product as any).minimumPrice ?? 0;
    cardSize = (product as any).defaultVariantSize ?? '';
    cardVariantId = (product as any).defaultVariantId;
  }

  const price = cardPrice;
  const variantId = cardVariantId;
  const size = cardSize || defaultVariant?.colorName || '';
  const stock = defaultVariant?.stock !== undefined ? defaultVariant.stock : (product as any).totalStock;

  // Assuming `oldPrice` might be available if there's a discount
  const oldPrice = (product as any).oldPrice || null;

  const { addItem } = useCart();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();
  const { activePromotions } = usePromotions();

  const inWishlist = variantId ? isInWishlist(variantId.toString()) : false;

  const applicablePromo = activePromotions.find(promo => {
    if (promo.promotionType === 'PRODUCT_DISCOUNT' && promo.configuration?.applicableProductIds?.includes(product.id)) return true;
    if (promo.promotionType === 'CATEGORY_DISCOUNT' && product.category?.id && promo.configuration?.applicableCategoryIds?.includes(product.category.id)) return true;
    if (promo.promotionType === 'FREE_PRODUCT') {
      const scope = promo.configuration?.buyScope;
      if (scope === 'SPECIFIC_PRODUCT' && promo.configuration?.buyVariantIds?.length) {
        return variantId && promo.configuration.buyVariantIds.includes(variantId);
      }
      if (scope === 'CATEGORY' && product.category?.id && promo.configuration?.buyCategoryId === product.category.id) return true;
      if (scope === 'ANY_PRODUCT' || (!scope && !promo.configuration?.buyVariantIds?.length && !promo.configuration?.buyCategoryId)) return true;
    }
    return false;
  });

  const badgeText = applicablePromo ? getPromoBadge(applicablePromo) : '';

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!variantId) return;

    const isBakhoorCategory = product.category?.type === 'BAKHOOR' || (product as any).categoryType === 'BAKHOOR' || product.category?.name?.toLowerCase() === 'bakhoor';
    const isFragranceVariant = (isAttar || isPerfume) && !isBakhoorCategory;

    if (isFragranceVariant) {
      setShowBottleModal(true);
    } else {
      addToCartWithBottle(null);
    }
  };

  const addToCartWithBottle = (bottle: any | null) => {
    if (!variantId) return;

    const bottlePrice = bottle?.price || 0;
    const basePrice = price + bottlePrice;

    addItem({
      id: '',
      productId: product.id.toString(),
      variantId: variantId,
      quantity: 1,
      name: product.name,
      image: image,
      size: (defaultVariant?.colorName) || size,
      originalPrice: basePrice,
      finalPrice: basePrice,
      bottle: bottle ? { id: bottle.id, name: bottle.name, price: bottle.price } : undefined
    });
    setShowBottleModal(false);
    onAfterAddToCart?.(variantId);
  };

  const handleQuickView = (e: React.MouseEvent) => {
    e.preventDefault();
    // For this phase, link Quick View to the product detail page, but in a real implementation this would open a modal.
    navigate(`/product/${product.id}${defaultType ? `?type=${defaultType}` : ''}`);
  };

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!variantId) return;
    if (onWishlistToggle) {
      onWishlistToggle(variantId);
      return;
    }
    if (inWishlist) {
      removeFromWishlist(variantId.toString());
    } else {
      addToWishlist(variantId.toString());
    }
  };

  return (
    <>
      <BottleSelectionModal
        isOpen={showBottleModal}
        onClose={() => setShowBottleModal(false)}
        onConfirm={addToCartWithBottle}
        selectedSize={size}
        productType={isPerfume ? 'PERFUME' : isAttar ? 'ATTAR' : ''}
      />
      <div className="group flex flex-col bg-white rounded-2xl border border-[#e4dcc8]/80 hover:border-[#d4af37]/75 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 shadow-[0_6px_24px_rgba(18,28,42,0.04)] hover:shadow-[0_22px_48px_rgba(18,28,42,0.12)] overflow-hidden h-full">
        {/* 1:1 Image Container */}
        <div className="product-media relative aspect-square bg-[#f6f2e9] overflow-hidden">
          {/* Promo / Featured Badges */}
          <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
            {badgeText && (
              <span className="home-badge-sheen bg-[#d4af37]/95 backdrop-blur-sm text-ink text-[8.5px] sm:text-[9px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-[9999px] border border-white/40 shadow-sm">
                {badgeText}
              </span>
            )}
            {product.featured && !badgeText && (
              <span className="home-badge-sheen bg-ink/90 backdrop-blur-sm text-[#e6c76c] text-[8.5px] sm:text-[9px] font-semibold uppercase tracking-[0.2em] px-2.5 py-1 rounded-[9999px] border border-[#d4af37]/35 shadow-sm">
                Featured
              </span>
            )}
          </div>

          {/* Wishlist Button */}
          <WishlistButton
            inWishlist={inWishlist}
            onToggle={handleToggleWishlist}
            disabled={!variantId}
            className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 z-10"
          />

          {/* Out of stock overlay */}
          {stock === 0 && (
            <div className="absolute inset-0 z-[5] bg-[#fbf9f5]/75 backdrop-blur-[2px] flex items-center justify-center">
              <span className="bg-ink/90 text-white text-[9.5px] font-semibold uppercase tracking-[0.22em] px-4 py-1.5 rounded-[9999px] border border-[#d4af37]/30 shadow-md">
                Sold Out
              </span>
            </div>
          )}

          {/* Product Image */}
          <Link
            to={`/product/${product.id}${defaultType ? `?type=${defaultType}` : ''}`}
            className="block w-full h-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          >
            {image && !imageError ? (
              <div className="relative w-full h-full">
                <img
                  src={getImageUrl(image)}
                  alt={product.name}
                  className={`w-full h-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] img-blur-up ${imageLoaded ? 'loaded' : ''}`}
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => {
                    setImageError(true);
                  }}
                />
                {secondaryImage && (
                  <img
                    src={getImageUrl(secondaryImage)}
                    alt={`${product.name} alternate view`}
                    className="w-full h-full object-cover absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] pointer-events-none"
                    loading="lazy"
                    decoding="async"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#121c2a]/18 via-[#121c2a]/[0.03] to-transparent pointer-events-none" aria-hidden="true" />
              </div>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-[#f8f5ec]">
                <Sparkles className="w-8 h-8 text-accent/70 mb-2 stroke-[1.5]" />
                <span className="text-[9.5px] tracking-[0.25em] uppercase text-ink/50 font-medium">Al Ahad</span>
              </div>
            )}
          </Link>

          {/* Desktop Floating Action Bar on Hover */}
          <div className="absolute inset-x-0 bottom-0 px-2 pb-2.5 pt-4 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hidden md:flex justify-center z-10 pointer-events-none">
            <div data-testid="card-action-dock" className="pointer-events-auto w-full flex items-center gap-1 p-1 rounded-[9999px] bg-[#fbf9f5]/95 backdrop-blur-md border border-[#e4dcc8] shadow-[0_8px_22px_rgba(18,28,42,0.12)]">
              <button
                onClick={handleQuickView}
                className="flex-1 min-w-0 h-8 px-1.5 inline-flex items-center justify-center rounded-[9999px] text-[8.5px] font-semibold uppercase tracking-[0.06em] text-ink/85 hover:text-ink hover:bg-[#efe8d8]/80 active:scale-[0.98] transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer"
              >
                Quick View
              </button>
              <button
                onClick={handleAddToCart}
                disabled={!variantId || stock === 0}
                className="flex-1 min-w-0 h-8 px-1.5 inline-flex items-center justify-center rounded-[9999px] bg-ink text-[#fbf9f5] border border-accent/30 text-[8.5px] font-semibold uppercase tracking-[0.06em] hover:bg-accent hover:text-ink hover:border-accent active:scale-[0.98] transition-all duration-200 disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-ink disabled:hover:text-[#fbf9f5] whitespace-nowrap shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent cursor-pointer"
              >
                {primaryActionLabel || 'Add to Cart'}
              </button>
            </div>
          </div>

          {/* Mobile Quick Add Floating Button (accessible on touch devices) */}
          <div className="md:hidden absolute bottom-1.5 right-1.5 z-10">
            <button
              onClick={handleAddToCart}
              disabled={!variantId || stock === 0}
              className="w-11 h-11 min-w-[44px] min-h-[44px] inline-flex items-center justify-center cursor-pointer disabled:opacity-40"
              aria-label={primaryActionLabel || 'Add to cart'}
              title={primaryActionLabel || 'Add to cart'}
            >
              <span className="w-9 h-9 rounded-[9999px] bg-ink/95 text-[#fbf9f5] border border-[#d4af37]/45 shadow-[0_6px_16px_rgba(18,28,42,0.24)] flex items-center justify-center active:scale-95 hover:bg-accent hover:text-ink transition-colors">
                <ShoppingCart className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>

        {/* Product Details */}
        <div className="px-3.5 py-4 sm:px-5 sm:py-5 flex flex-col items-center text-center bg-gradient-to-b from-white via-white to-[#fcf9f2] flex-1 justify-between">
          <div className="w-full flex flex-col items-center">
            {/* Category Eyebrow with flanking gold accents */}
            <div className="inline-flex items-center justify-center gap-2 mb-1.5 max-w-full">
              <span className="w-3 h-px bg-[#d4af37]/55 shrink-0" aria-hidden="true" />
              <span className="text-[8.5px] sm:text-[9.5px] text-[#9b7622] uppercase tracking-[0.22em] font-semibold truncate">
                {(product.category?.type === 'BAKHOOR' || (product as any).categoryType === 'BAKHOOR' || product.category?.name?.toLowerCase() === 'bakhoor')
                  ? 'Bakhoor'
                  : defaultType === 'perfume' ? 'Perfumes' : defaultType === 'attar' ? 'Attars' : (product.category?.name || (product as any).categoryName || 'Fragrance')}
              </span>
              <span className="w-3 h-px bg-[#d4af37]/55 shrink-0" aria-hidden="true" />
            </div>

            {/* Product Title */}
            <Link
              to={`/product/${product.id}${defaultType ? `?type=${defaultType}` : ''}`}
              className="rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent block w-full"
            >
              <h3 className="font-headline-md text-[14px] sm:text-[17px] md:text-[18px] text-ink group-hover:text-[#90690a] transition-colors duration-300 line-clamp-2 font-normal tracking-wide leading-snug">
                {sanitizeText(product.name)}
              </h3>
            </Link>

            {/* Star Rating (only takes space when reviews exist) */}
            {(() => {
              const rating = (product as any).averageRating ?? product.averageRating ?? 0;
              const count = (product as any).reviewCount ?? product.reviewCount ?? 0;
              if (count <= 0) return null;
              return (
                <div className="flex items-center justify-center gap-1.5 mt-2">
                  <StarRating rating={rating} size={11} />
                  <span className="text-[9.5px] sm:text-[10px] text-[#8a8171] font-mono">({count})</span>
                </div>
              );
            })()}
          </div>

          {/* Champagne Gold Divider + Pricing & Size Pill */}
          <div className="w-full mt-3.5 pt-3 relative flex items-center justify-center gap-2 flex-wrap">
            <span
              className="absolute top-0 inset-x-2 h-px bg-gradient-to-r from-transparent via-[#d4af37]/35 to-transparent pointer-events-none"
              aria-hidden="true"
            />
            <div className="flex items-baseline gap-1.5 sm:gap-2">
              {oldPrice && (
                <span className="text-[11px] sm:text-xs text-[#8a8171] line-through font-light">
                  {formatPrice(Number(oldPrice))}
                </span>
              )}
              <span className="font-sans font-medium text-ink/90 text-[13.5px] sm:text-[15px] tracking-[0.02em] tabular-nums">
                {formatPrice(Number(price))}
              </span>
            </div>

            {((product as any).colorCount > 1) ? (
              <span className="text-[8.5px] sm:text-[9px] text-[#9b7622] tracking-[0.14em] uppercase font-semibold bg-[#fdf8eb] px-2.5 py-0.5 rounded-[9999px] border border-[#d4af37]/35">
                +{(product as any).colorCount} {(defaultVariant?.colorName || product.variants?.some((v: any) => v.colorName)) ? 'Colours' : 'Variants'}
              </span>
            ) : size ? (
              <span className="text-[8.5px] sm:text-[9px] text-[#6d6455] tracking-[0.15em] uppercase font-medium bg-[#f6f1e6] px-2.5 py-0.5 rounded-[9999px] border border-[#e4dcc8]">
                {size}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
});
