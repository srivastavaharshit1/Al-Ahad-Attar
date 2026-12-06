import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../../hooks/useWishlist';
import { type WishlistItem } from '../../services/wishlistService';
import { apiClient } from '../../api/axios';
import { Loader } from '../../components/ui/Loader';
import { useInView } from '../../hooks/useInView';
import { resolveProductImage } from '../../utils/productUtils';
import { ProductCard } from '../../components/product/ProductCard';
import type { Product } from '../../types/product';

const getCategoryDisplayName = (productType?: string): string => {
  switch ((productType || '').toUpperCase()) {
    case 'ATTAR':
    case 'ATTARS':
      return 'Attars';
    case 'PERFUME':
    case 'PERFUMES':
      return 'Perfumes';
    case 'BAKHOOR':
    case 'INCENSE':
      return 'Bakhoor';
    default:
      return productType || 'Al Ahad';
  }
};

const getWishlistDefaultType = (productType?: string): string | undefined => {
  const upper = (productType || '').toUpperCase();
  if (upper === 'ATTAR' || upper === 'ATTARS') return 'attar';
  if (upper === 'PERFUME' || upper === 'PERFUMES') return 'perfume';
  return undefined;
};

const toWishlistProduct = (item: WishlistItem): Product => {
  const { variant } = item;
  const thumbnail = resolveProductImage(variant.productImages, variant.productType) || variant.imageUrl || '';

  return {
    id: variant.productId || variant.id,
    name: variant.productName || 'Al Ahad Fragrance',
    slug: String(variant.productId || variant.id),
    description: '',
    brand: 'Al Ahad',
    fragranceFamily: '',
    topNotes: '',
    middleNotes: '',
    baseNotes: '',
    longevity: '',
    projection: '',
    gender: 'UNISEX',
    featured: false,
    featuredInCollection: false,
    active: variant.active ?? true,
    category: {
      id: 0,
      name: getCategoryDisplayName(variant.productType),
      description: '',
      image: thumbnail,
      type: variant.productType || '',
      active: true,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    },
    categoryName: getCategoryDisplayName(variant.productType),
    minimumPrice: variant.price,
    averageRating: 0,
    reviewCount: 0,
    variants: [
      {
        ...variant,
        imageUrl: variant.imageUrl || thumbnail,
        active: variant.active ?? true,
      },
    ],
    images: variant.productImages || [],
    createdAt: item.createdAt,
    updatedAt: item.createdAt,
  };
};

export const Wishlist: React.FC = () => {
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { productIds, removeFromWishlist } = useWishlist();
  const { ref, inView } = useInView<HTMLDivElement>();

  useEffect(() => {
    let isCancelled = false;
    const fetchWishlistItems = async () => {
      try {
        setIsLoading(true);
        const promises = productIds.map(id => apiClient.get(`/variants/${id}`));
        const results = await Promise.allSettled(promises);
        if (isCancelled) return;

        const fetchedItems: WishlistItem[] = [];
        const missingIds: string[] = [];

        results.forEach((res, idx) => {
          const id = productIds[idx];
          if (res.status === 'fulfilled' && res.value?.data?.data) {
            fetchedItems.push({
              id: res.value.data.data.id,
              variant: res.value.data.data,
              createdAt: new Date().toISOString()
            });
          } else if (res.status === 'rejected') {
            const status = res.reason?.response?.status;
            // Only purge if confirmed permanently missing/deactivated (404 or 410)
            if (status === 404 || status === 410) {
              missingIds.push(id);
            } else {
              console.warn(`Temporary issue fetching wishlist variant ${id}:`, res.reason);
            }
          }
        });

        // Purge permanently deleted variant IDs from local wishlist
        if (missingIds.length > 0) {
          missingIds.forEach(id => removeFromWishlist(id));
        }

        setWishlist(fetchedItems);
      } catch (error) {
        console.error("Failed to fetch wishlist items", error);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    if (productIds.length > 0) {
      fetchWishlistItems();
    } else {
      setWishlist([]);
      setIsLoading(false);
    }

    return () => {
      isCancelled = true;
    };
  }, [productIds]);

  const handleRemove = async (variantId: number) => {
    try {
      await removeFromWishlist(variantId.toString());
      setWishlist(prev => prev.filter(item => item.variant.id !== variantId));
    } catch (error) {
      console.error("Failed to remove item", error);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-16 min-h-screen">
        <Loader />
      </div>
    );
  }

  return (
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop py-10 md:py-16 min-h-screen">
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-accent text-[10px] font-label-md uppercase tracking-[0.3em] mb-2 block">Saved Items</span>
          <h1 className="font-display-sm text-display-sm text-on-surface">My Wishlist</h1>
        </div>
        <p className="text-on-surface-variant font-label-md">{wishlist.length} Items</p>
      </div>

      {wishlist.length > 0 ? (
        <div ref={ref} className={`grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 md:gap-8 reveal ${inView ? 'in-view' : ''}`}>
          {wishlist.map((item, idx) => (
            <div key={item.id} className={`stagger-${(idx % 3) + 1}`}>
              <ProductCard
                product={toWishlistProduct(item)}
                defaultType={getWishlistDefaultType(item.variant.productType)}
                primaryActionLabel="Move to Cart"
                onAfterAddToCart={() => handleRemove(item.variant.id)}
                onWishlistToggle={() => handleRemove(item.variant.id)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center text-center py-20 px-6 border border-outline-variant rounded-DEFAULT bg-surface-container-lowest max-w-2xl mx-auto mt-12">
          <div className="w-16 h-16 border border-accent rounded-full flex items-center justify-center mb-6">
            <span className="material-symbols-outlined text-accent text-2xl">favorite_border</span>
          </div>
          <h2 className="font-headline-md text-on-surface mb-2 tracking-widest uppercase">Your Wishlist Is Empty</h2>
          <p className="font-body-md text-on-surface-variant mb-8 leading-relaxed max-w-md">
            Save your favorite perfumes and attars here to find them quickly later. Browse our collection to start curating your perfect scent wardrobe.
          </p>
          <Link to="/collections" className="btn btn-primary inline-flex items-center">
            Explore Collection
          </Link>
        </div>
      )}
    </div>
  );
};
