import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Gift,
  Lock,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { formatPrice } from '../utils/formatPrice';
import { getImageUrl } from '../utils/getImageUrl';
import { sanitizeText } from '../utils/textUtils';
import { useStoreSettings } from '../context/StoreSettingsContext';
import { useInView } from '../hooks/useInView';
import { PromotionsCard } from '../components/ui/PromotionsCard';

export const Cart: React.FC = () => {
  const { settings } = useStoreSettings();
  const {
    items,
    removeItem,
    updateQuantity,
    subtotal,
    offerDiscount,
    itemCount,
    appliedPromotions,
    cartDiscount,
    removeFreeItem,
    isGiftWrapped,
    setIsGiftWrapped,
    giftMessage,
    setGiftMessage,
    freeProductOptions,
    addFreeItem,
  } = useCart();

  const { ref: itemsRef, inView: itemsInView } = useInView<HTMLDivElement>();
  const [addingFreeGift, setAddingFreeGift] = useState<{ promotionId: number; variantId: number } | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set());

  const markImageBroken = (id: string) => {
    setBrokenImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  };

  const handleAddFreeGift = async (promotionId: number, variantId: number) => {
    if (addingFreeGift) return;
    setAddingFreeGift({ promotionId, variantId });
    try {
      await addFreeItem(promotionId, variantId);
    } finally {
      setAddingFreeGift(null);
    }
  };

  const shippingThreshold = settings?.freeShippingThreshold !== undefined ? settings.freeShippingThreshold : 500;
  const totalAfterOffer = subtotal - offerDiscount;
  const shippingCharge = settings?.shippingCharge !== undefined ? settings.shippingCharge : 50;

  const isFreeShipping =
    appliedPromotions && appliedPromotions.some((p: any) => p.name?.includes('Free Shipping'));
  const shippingCost = isFreeShipping ? 0 : totalAfterOffer > shippingThreshold ? 0 : shippingCharge;
  const selectedGiftPrice = isGiftWrapped && settings?.isGiftWrapEnabled ? settings.giftWrapPrice || 0 : 0;

  const total = totalAfterOffer - cartDiscount + shippingCost + selectedGiftPrice;
  const totalSavings = offerDiscount + cartDiscount;

  const packagingUpgradesPrice = items.reduce(
    (sum, item) => sum + (item.bottle?.price || 0) * item.quantity,
    0
  );
  const itemsSubtotalWithoutPackaging = subtotal - packagingUpgradesPrice;

  const amountToFreeShipping = Math.max(0, shippingThreshold - totalAfterOffer);
  const freeShippingProgress = shippingThreshold > 0 ? Math.min(100, (totalAfterOffer / shippingThreshold) * 100) : 100;

  // ─── Empty State ──────────────────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div className="min-h-[78vh] flex flex-col items-center justify-center px-4 py-16 bg-gradient-to-b from-[#fbf9f5] via-[#faf6ec] to-[#fbf9f5]">
        <div className="max-w-lg w-full flex flex-col items-center text-center px-8 py-12 sm:p-12 bg-white rounded-2xl border border-[#e4dcc8]/90 shadow-[0_14px_42px_rgba(18,28,42,0.06)] relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#b8860b] via-[#e2c265] to-[#b8860b]" />

          <div className="w-20 h-20 rounded-[9999px] bg-gradient-to-br from-[#fcf7e8] to-[#f3e6c3] border border-[#d4af37]/45 shadow-inner flex items-center justify-center mb-6">
            <ShoppingBag className="w-8 h-8 text-[#90690a] stroke-[1.5]" />
          </div>

          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="h-px w-6 bg-[#d4af37]/50" />
            <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#90690a]">
              Your Sanctuary Bag
            </span>
            <span className="h-px w-6 bg-[#d4af37]/50" />
          </div>

          <h1 className="text-3xl font-serif text-ink mb-3 tracking-tight">Your Cart Is Empty</h1>
          <p className="text-sm text-[#5b5346] leading-relaxed mb-8 max-w-sm">
            Begin curating your signature scent wardrobe with our pure attars, fine perfumes, and artisanal bakhoor.
          </p>

          <Link
            to="/collections"
            className="inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-[9999px] bg-ink text-[#fbf9f5] border border-[#d4af37]/35 text-[11px] font-semibold uppercase tracking-[0.2em] hover:bg-accent hover:text-ink hover:border-accent transition-all duration-300 shadow-[0_8px_22px_rgba(18,28,42,0.14)]"
          >
            <span>Explore Collection</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  // ─── Active Cart ──────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen pb-16 md:pb-24 bg-[#fbf9f5]">
      {/* ── Boutique Header ── */}
      <header className="bg-gradient-to-b from-white via-[#fcfaf5] to-[#fbf9f5] border-b border-[#e4dcc8]/85 px-4 sm:px-6 lg:px-8 py-7 md:py-10 mb-7 md:mb-10">
        <div className="max-w-[1200px] mx-auto flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#c59b38]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.26em] text-[#90690a]">
                Your Curated Bag
              </span>
            </div>
            <h1 className="text-3xl md:text-[40px] font-serif text-ink tracking-tight leading-none">
              Shopping Cart
            </h1>
            <p className="text-xs sm:text-sm text-[#5b5346] mt-2">
              Artisanal blends carefully prepared with complimentary protective packaging.
            </p>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-4 sm:gap-5 pt-4 md:pt-0 border-t md:border-t-0 border-[#ece4d3]">
            <Link
              to="/collections"
              className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#5b5346] hover:text-[#90690a] transition-colors group"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>Continue Shopping</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[9999px] bg-[#fdf8ee] border border-[#e2d3b0] text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#7a5b00]">
              <ShoppingBag className="w-3 h-3" />
              <span>
                {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
              </span>
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 w-full">
        {/* ── Mobile Quick Checkout Strip ── */}
        <div className="lg:hidden mb-6 rounded-2xl bg-white border border-[#e4dcc8] p-4 shadow-[0_4px_16px_rgba(18,28,42,0.04)] flex items-center justify-between gap-3">
          <div>
            <span className="block text-[10px] font-medium uppercase tracking-[0.16em] text-[#8a8171]">
              Order Total ({itemCount} {itemCount === 1 ? 'item' : 'items'})
            </span>
            <span className="price-text text-xl text-ink">{formatPrice(total)}</span>
          </div>
          <Link
            to="/checkout"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[9999px] bg-ink text-[#fbf9f5] border border-[#d4af37]/35 text-[11px] font-semibold uppercase tracking-[0.16em] hover:bg-accent hover:text-ink transition-colors shadow-sm shrink-0"
          >
            <span>Checkout</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* ─── LEFT COLUMN: Items, Free Gifts, Gift Wrap, Promotions ─── */}
          <div ref={itemsRef} className={`lg:col-span-7 flex flex-col gap-5 reveal ${itemsInView ? 'in-view' : ''}`}>
            {items.map((item) => {
              const showFallback = !item.image || brokenImages.has(item.id);
              const productLink = !item.isGiftSet && item.productId ? `/product/${item.productId}` : null;
              const displayName = sanitizeText(item.name || 'Al Ahad Fragrance');
              const lineTotal = (item.finalPrice || 0) * item.quantity;
              const origTotal = (item.originalPrice || 0) * item.quantity;
              const unitPrice = item.finalPrice || 0;

              const mediaContent = !showFallback ? (
                <img
                  src={getImageUrl(item.image!)}
                  alt={displayName}
                  onError={() => markImageBroken(item.id)}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#faf6ec] to-[#f1e9d6] px-2 text-center">
                  <div className="w-9 h-9 rounded-[9999px] border border-[#d4af37]/40 bg-white/70 flex items-center justify-center mb-1.5 shadow-sm">
                    <Sparkles className="w-4 h-4 text-[#b58d27] stroke-[1.5]" />
                  </div>
                  <span className="text-[8px] font-semibold uppercase tracking-[0.22em] text-[#8a7d65]">
                    Al Ahad
                  </span>
                </div>
              );

              return (
                <article
                  key={item.id}
                  className="group bg-white rounded-2xl border border-[#e4dcc8]/90 hover:border-[#d4af37]/75 p-4 sm:p-6 shadow-[0_4px_22px_rgba(18,28,42,0.035)] hover:shadow-[0_12px_34px_rgba(18,28,42,0.075)] transition-all duration-300 flex flex-col sm:flex-row gap-4 sm:gap-5"
                >
                  {/* Thumbnail */}
                  {productLink ? (
                    <Link
                      to={productLink}
                      className="w-full sm:w-32 aspect-[4/3] sm:aspect-square sm:h-32 rounded-xl overflow-hidden shrink-0 border border-[#e4dcc8]/75 bg-[#faf7f0] block"
                    >
                      {mediaContent}
                    </Link>
                  ) : (
                    <div className="w-full sm:w-32 aspect-[4/3] sm:aspect-square sm:h-32 rounded-xl overflow-hidden shrink-0 border border-[#e4dcc8]/75 bg-[#faf7f0]">
                      {mediaContent}
                    </div>
                  )}

                  {/* Details */}
                  <div className="flex-grow min-w-0 flex flex-col justify-between">
                    <div className="flex justify-between items-start gap-4">
                      <div className="min-w-0">
                        {productLink ? (
                          <Link
                            to={productLink}
                            className="font-serif text-lg sm:text-[21px] text-ink hover:text-[#90690a] transition-colors leading-snug block"
                          >
                            {displayName}
                          </Link>
                        ) : (
                          <h3 className="font-serif text-lg sm:text-[21px] text-ink leading-snug">
                            {displayName}
                          </h3>
                        )}

                        {/* Variant & Packaging Chips */}
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          {item.isGiftSet ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[9999px] text-[10px] font-semibold uppercase tracking-[0.12em] bg-[#fdf8ee] text-[#8b6914] border border-[#e2d3b0]">
                              <Gift className="w-3 h-3" />
                              Curated Gift Set
                            </span>
                          ) : (
                            item.size && (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-[9999px] text-[10px] font-medium uppercase tracking-[0.12em] bg-[#faf7f0] text-[#5b5346] border border-[#e4dcc8]">
                                {(item.size || '').match(/\d|\b(ml|gm?|pack|box|set)\b/i) ? `${item.size}` : `Colour: ${item.size}`}
                              </span>
                            )
                          )}

                          {!item.isGiftSet && item.bottle && item.bottle.name && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[9999px] text-[10.5px] font-medium bg-[#fdf8ee] text-[#7a5b00] border border-[#e5d6b5]">
                              <Package className="w-3 h-3 text-[#b08823]" />
                              <span>{item.bottle.name}</span>
                              {item.bottle.price > 0 && (
                                <span className="price-text opacity-85">+{formatPrice(item.bottle.price)}</span>
                              )}
                            </span>
                          )}

                          {item.freeItem && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[9999px] text-[9.5px] font-semibold uppercase tracking-[0.14em] bg-[#edf6f0] text-[#2f7a4a] border border-[#c3e2cd]">
                              <Sparkles className="w-2.5 h-2.5" />
                              Complimentary Gift
                            </span>
                          )}
                        </div>

                        {item.isGiftSet && item.includedItems && item.includedItems.length > 0 && (
                          <p className="text-[11px] text-[#5b5346] mt-2 leading-relaxed">
                            Includes:{' '}
                            {item.includedItems
                              .map((inc) => `${sanitizeText(inc.productName || 'Attar')} (${inc.variantSize || ''})`)
                              .join(' • ')}
                          </p>
                        )}
                      </div>

                      {/* Price Column */}
                      <div className="text-right shrink-0">
                        <span className="price-text text-lg sm:text-[19px] text-ink block">
                          {item.freeItem ? 'FREE' : formatPrice(lineTotal)}
                        </span>
                        {!item.freeItem && item.quantity > 1 && (
                          <span className="price-text text-[11px] text-[#8a8171] block mt-0.5">
                            {formatPrice(unitPrice)} each
                          </span>
                        )}
                        {!item.freeItem && (item.discountAmount || 0) > 0 && (
                          <span className="price-text text-[11px] text-[#8a8171] line-through block mt-0.5">
                            {formatPrice(origTotal)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quantity & Remove Row */}
                    <div className="flex items-center justify-between pt-3.5 mt-4 border-t border-[#f0eadc]">
                      <div className="inline-flex items-center rounded-[9999px] border border-[#e4dcc8] bg-[#fbf9f5] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1, true)}
                          disabled={item.freeItem}
                          aria-label={`Decrease quantity of ${displayName}`}
                          className="w-7 h-7 rounded-[9999px] flex items-center justify-center text-ink hover:bg-white hover:shadow-sm transition-all disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="price-text min-w-[2.25rem] text-center text-xs text-ink select-none">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1, true)}
                          disabled={item.freeItem}
                          aria-label={`Increase quantity of ${displayName}`}
                          className="w-7 h-7 rounded-[9999px] flex items-center justify-center text-ink hover:bg-white hover:shadow-sm transition-all disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => (item.freeItem ? removeFreeItem(item.id) : removeItem(item.id))}
                        aria-label={`Remove ${displayName} from cart`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9999px] text-[11px] font-medium text-[#756c5e] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/35 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Unlocked Rewards (Free Gifts) */}
            {freeProductOptions && freeProductOptions.length > 0 && (
              <section className="rounded-2xl border border-[#d4af37]/60 bg-gradient-to-br from-white via-white to-[#fdf8ee] p-5 md:p-6 shadow-[0_6px_26px_rgba(18,28,42,0.04)]">
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="w-11 h-11 rounded-[9999px] bg-gradient-to-br from-[#faf1da] to-[#f2dfb1] border border-[#d4af37]/50 flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5 text-[#8b6914]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold tracking-[0.2em] uppercase text-[#8b6914]">
                      Unlocked Rewards
                    </h3>
                    <p className="text-xs text-[#5b5346] mt-0.5">
                      Congratulations — select a complimentary gift to include in your order.
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  {Object.entries(
                    freeProductOptions.reduce((acc: any, option: any) => {
                      const promoName = option.promotion || 'Special Offer';
                      if (!acc[promoName]) acc[promoName] = [];
                      acc[promoName].push(option);
                      return acc;
                    }, {})
                  ).map(([promoName, options]: [string, any], index: number) => (
                    <div key={index}>
                      <div className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-ink mb-3">
                        {promoName}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {options.map((option: any) => {
                          const isAdding =
                            addingFreeGift?.promotionId === option.promotionId &&
                            addingFreeGift?.variantId === option.variantId;
                          const selectedQuantity = items
                            .filter(
                              (i) =>
                                i.freeItem &&
                                i.freePromotionId === option.promotionId &&
                                i.variantId === String(option.variantId)
                            )
                            .reduce((sum, i) => sum + i.quantity, 0);

                          return (
                            <div
                              key={`${option.promotionId}-${option.variantId}`}
                              className={`border rounded-xl p-3 flex gap-3 items-center transition-all ${
                                selectedQuantity > 0
                                  ? 'bg-[#fdf8ee] border-[#d4af37]/75'
                                  : 'bg-white border-[#e4dcc8] hover:border-[#d4af37]/60'
                              }`}
                            >
                              <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[#e4dcc8]/70 bg-[#faf7f0]">
                                {option.image ? (
                                  <img
                                    src={getImageUrl(option.image)}
                                    alt={option.productName}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Sparkles className="w-4 h-4 text-[#c59b38]" />
                                  </div>
                                )}
                              </div>

                              <div className="flex-grow min-w-0 flex flex-col justify-between">
                                <div>
                                  <div className="font-serif text-[13px] text-ink leading-snug truncate">
                                    {sanitizeText(option.productName)}
                                    {selectedQuantity > 0 && (
                                      <span className="ml-1.5 text-[9.5px] font-sans font-semibold uppercase text-[#8b6914]">
                                        ({selectedQuantity} in bag)
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#5b5346] mt-0.5">
                                    {option.variant}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleAddFreeGift(option.promotionId, option.variantId)}
                                  disabled={!!addingFreeGift}
                                  className="mt-2.5 w-full py-1.5 rounded-[9999px] bg-ink text-[#fbf9f5] hover:bg-accent hover:text-ink text-[9.5px] font-semibold uppercase tracking-[0.18em] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  {isAdding ? 'Adding...' : 'Choose Gift'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Artisanal Gift Wrapping Toggle */}
            {settings?.isGiftWrapEnabled && (
              <section
                className={`rounded-2xl border p-5 transition-all duration-300 shadow-[0_4px_18px_rgba(18,28,42,0.03)] ${
                  isGiftWrapped
                    ? 'bg-gradient-to-br from-white via-[#fefcf7] to-[#fdf6e4] border-[#d4af37]/80'
                    : 'bg-white border-[#e4dcc8]/90 hover:border-[#d4af37]/60'
                }`}
              >
                <div
                  role="checkbox"
                  aria-checked={isGiftWrapped}
                  tabIndex={0}
                  onClick={() => setIsGiftWrapped(!isGiftWrapped)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsGiftWrapped(!isGiftWrapped);
                    }
                  }}
                  className="flex items-start gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4af37] rounded-xl"
                >
                  <div
                    className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-all ${
                      isGiftWrapped
                        ? 'bg-[#8b6914] border-[#8b6914] text-white shadow-sm'
                        : 'bg-[#fbf9f5] border-[#d2c6ae]'
                    }`}
                  >
                    {isGiftWrapped && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </div>

                  <div className="flex-grow min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold tracking-[0.14em] uppercase text-ink">
                        <Gift className="w-4 h-4 text-[#90690a]" />
                        <span>Pack this order as a gift</span>
                      </span>
                      <span className="price-text text-xs px-2.5 py-0.5 rounded-[9999px] bg-[#fdf8ee] border border-[#e4d5b2] text-[#7a5b00]">
                        +{formatPrice(settings.giftWrapPrice || 0)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5b5346] mt-1">
                      Includes signature gold-embossed box presentation and custom wax-sealed note card.
                    </p>
                  </div>
                </div>

                {isGiftWrapped && (
                  <div className="mt-4 pl-9">
                    <textarea
                      value={giftMessage || ''}
                      onChange={(e) => setGiftMessage(e.target.value)}
                      placeholder="Write a personal note to include inside your gift box (optional)..."
                      className="w-full rounded-xl border border-[#e0d4bc] bg-white px-3.5 py-2.5 text-xs text-ink placeholder:text-[#8a8171] outline-none min-h-[82px] resize-y focus:border-[#c9a227] focus:ring-2 focus:ring-[#d4af37]/25 transition-all"
                    />
                  </div>
                )}
              </section>
            )}

            {/* Promotions / Coupons */}
            <PromotionsCard />
          </div>

          {/* ─── RIGHT COLUMN: Sticky Order Summary ─── */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-2xl bg-white border border-[#e4dcc8]/95 shadow-[0_14px_40px_rgba(18,28,42,0.06)] overflow-hidden">
              <div className="h-1 bg-gradient-to-r from-[#b8860b] via-[#e2c265] to-[#b8860b]" />

              <div className="bg-gradient-to-b from-[#fcf9f2] to-white px-6 sm:px-7 pt-6 pb-5 border-b border-[#efe9da]">
                <span className="block text-[9.5px] font-semibold uppercase tracking-[0.24em] text-[#90690a] mb-1">
                  Review Order
                </span>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-2xl font-serif text-ink">Order Summary</h2>
                  <span className="text-[11px] font-medium text-[#5b5346]">
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-7">
                {/* Free Shipping Banner */}
                <div
                  className={`rounded-xl p-3.5 mb-6 border ${
                    !isFreeShipping && shippingCost > 0
                      ? 'bg-[#fdf8ee] border-[#e8d9b8]'
                      : 'bg-[#f3f9f5] border-[#c8e4d1]'
                  }`}
                >
                  {!isFreeShipping && shippingCost > 0 ? (
                    <>
                      <div className="flex justify-between items-center mb-2 text-[10.5px] uppercase font-semibold tracking-[0.14em]">
                        <span className="inline-flex items-center gap-1.5 text-[#8b6914]">
                          <Truck className="w-3.5 h-3.5" />
                          <span>Free Express Delivery</span>
                        </span>
                        <span className="price-text text-ink">{Math.round(freeShippingProgress)}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-[9999px] bg-[#eadfc9] overflow-hidden mb-2">
                        <div
                          className="h-full rounded-[9999px] bg-gradient-to-r from-[#b8860b] to-[#d4af37] transition-all duration-500"
                          style={{ width: `${freeShippingProgress}%` }}
                        />
                      </div>
                      <p className="text-[11.5px] text-[#5b5346]">
                        Add <span className="price-text text-ink">{formatPrice(amountToFreeShipping)}</span> more to unlock complimentary shipping
                      </p>
                    </>
                  ) : (
                    <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#26693e]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Complimentary Express Shipping Unlocked</span>
                    </div>
                  )}
                </div>

                {/* Breakdown Lines */}
                <div className="space-y-3 text-[13px] mb-5">
                  <div className="flex justify-between items-center">
                    <span className="text-[#5b5346]">Items Subtotal</span>
                    <span className="price-text text-ink">{formatPrice(itemsSubtotalWithoutPackaging)}</span>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-[#5b5346]">Flacon &amp; Packaging</span>
                    <span
                      className={
                        packagingUpgradesPrice > 0
                          ? 'price-text text-ink'
                          : 'text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#8b6914]'
                      }
                    >
                      {packagingUpgradesPrice > 0 ? formatPrice(packagingUpgradesPrice) : 'Standard (Free)'}
                    </span>
                  </div>

                  {isGiftWrapped && settings?.isGiftWrapEnabled && (
                    <div className="flex justify-between items-center">
                      <span className="text-[#5b5346]">Gift Presentation</span>
                      <span className="price-text text-ink">{formatPrice(selectedGiftPrice)}</span>
                    </div>
                  )}

                  {totalSavings > 0 && (
                    <div className="flex justify-between items-center text-[#2f7a4a]">
                      <span>Offer &amp; Coupon Savings</span>
                      <span className="price-text">-{formatPrice(totalSavings)}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="text-[#5b5346]">Express Shipping</span>
                    <span
                      className={
                        shippingCost === 0
                          ? 'text-[11px] font-semibold uppercase tracking-[0.12em] text-[#2f7a4a]'
                          : 'price-text text-ink'
                      }
                    >
                      {shippingCost === 0 ? 'FREE' : formatPrice(shippingCost)}
                    </span>
                  </div>
                </div>

                {/* Highlighted Total Box */}
                <div className="rounded-xl bg-[#faf7f0] border border-[#e6dcc7] px-4 py-4 mb-6 flex justify-between items-center">
                  <div>
                    <span className="block text-base font-serif text-ink">Total</span>
                    <span className="text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#7c7364]">
                      Inclusive of all taxes
                    </span>
                  </div>
                  <span className="price-text text-2xl text-ink">{formatPrice(total)}</span>
                </div>

                {/* Primary CTA */}
                <Link
                  to="/checkout"
                  className="w-full py-4 px-6 rounded-[9999px] flex items-center justify-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#fbf9f5] bg-ink border border-[#d4af37]/40 hover:bg-accent hover:text-ink hover:border-accent active:scale-[0.99] transition-all duration-300 shadow-[0_10px_26px_rgba(18,28,42,0.18)]"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {/* Trust Pillars */}
                <div className="mt-6 pt-5 border-t border-[#f0eadc] grid grid-cols-3 gap-2 text-center">
                  <div className="flex flex-col items-center gap-1.5">
                    <Lock className="w-4 h-4 text-[#90690a]" />
                    <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#5b5346]">
                      256-Bit SSL
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <Truck className="w-4 h-4 text-[#90690a]" />
                    <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#5b5346]">
                      Safe Dispatch
                    </span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#90690a]" />
                    <span className="text-[9.5px] font-medium uppercase tracking-[0.12em] text-[#5b5346]">
                      100% Authentic
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
