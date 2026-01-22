import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useWishlistStore = create(
  persist(
    (set, get) => ({
      wishlistItems: [],
      
      addToWishlist: async (product, selectedVariant = null) => {
        const { wishlistItems } = get();
        const authStore = require('./authStore').default;
        const token = authStore.getState().token;

        const itemId = selectedVariant ? `${product._id}-${selectedVariant._id}` : product._id;

        const existingItem = wishlistItems.find(item => {
          if (selectedVariant) {
            return item._id === product._id && item.selectedVariant?._id === selectedVariant._id;
          }
          return item._id === product._id;
        });

        if (!token) {
          if (existingItem) {
            const updatedItems = wishlistItems.filter(item => {
              if (selectedVariant) return !(item._id === product._id && item.selectedVariant?._id === selectedVariant._id);
              return item._id !== product._id;
            });
            set({ wishlistItems: updatedItems });
            return { success: true, action: 'removed' };
          }
          const wishlistItem = {
            ...product,
            selectedVariant: selectedVariant,
            addedAt: new Date().toISOString(),
            wishlistItemId: itemId
          };
          set({ wishlistItems: [...wishlistItems, wishlistItem] });
          return { success: true, action: 'added' };
        }

        try {
          if (existingItem) {
            const serverId = existingItem.serverId;
            if (serverId) {
              await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist/${serverId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
              });
            } else {
              await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ productId: product._id, variantId: selectedVariant?._id || '' })
              }).catch(() => {});
            }

            const updatedItems = wishlistItems.filter(item => {
              if (selectedVariant) return !(item._id === product._id && item.selectedVariant?._id === selectedVariant._id);
              return item._id !== product._id;
            });
            set({ wishlistItems: updatedItems });
            return { success: true, action: 'removed' };
          }

          const payload = {
            productId: product._id,
            variantId: selectedVariant?._id || '',
            title: product.title || '',
            price: product.price || 0,
            image: (product.images && product.images[0]) || '',
            metadata: { category: product.category }
          };

          const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(payload)
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || 'Failed to add to wishlist');
          }

          const data = await res.json();
          const wishlistItem = {
            ...product,
            selectedVariant: selectedVariant,
            addedAt: new Date().toISOString(),
            wishlistItemId: itemId,
            serverId: data.data?._id || data.data?._id || undefined
          };

          set({ wishlistItems: [...wishlistItems, wishlistItem] });
          return { success: true, action: 'added' };
        } catch (error) {
          return { success: false, error: error.message };
        }
      },
      
      removeFromWishlist: async (productId, variantId = null) => {
        const { wishlistItems } = get();
        const authStore = require('./authStore').default;
        const token = authStore.getState().token;

        const item = wishlistItems.find(i => i._id === productId && (variantId ? i.selectedVariant?._id === variantId : true));

        if (token && item && item.serverId) {
          await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist/${item.serverId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => {
            console.error('Failed to remove item from server wishlist');
          });
        }

        const updatedItems = wishlistItems.filter(i => {
          if (variantId) return !(i._id === productId && i.selectedVariant?._id === variantId);
          return i._id !== productId;
        });
        set({ wishlistItems: updatedItems });
        return { success: true };
      },

      clearWishlist: async () => {
        const authStore = require('./authStore').default;
        const token = authStore.getState().token;
        if (token) {
          await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => {});
        }
        set({ wishlistItems: [] });
      },

      setWishlistItems: (items) => set({ wishlistItems: items }),

      loadWishlistFromServer: async () => {
        const authStore = require('./authStore').default;
        const token = authStore.getState().token;
        if (!token) return;
        try {
          const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/wishlist`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) return;
          const data = await res.json();
          if (data.success) {
            const items = (data.data.wishlist || []).map(i => ({
              _id: i.productId || (i.product && i.product._id),
              serverId: i.wishlistId || i._id,
              title: (i.product && i.product.title) || i.title || null,
              price: (i.product && i.product.price) || i.price || 0,
              images: (i.product && i.product.images) || (i.image ? [i.image] : []),
              product: i.product || null,
              stock: i.stock || 0,
              inCart: !!i.inCart,
              addedAt: i.addedAt,
              metadata: i.metadata || {}
            }));
            set({ wishlistItems: items });
          }
        } catch (e) {
        }
      },
      
      isInWishlist: (productId, variantId = null) => {
        const { wishlistItems } = get();
        if (variantId) {
          return wishlistItems.some(item => 
            item._id === productId && item.selectedVariant?._id === variantId
          );
        }
        return wishlistItems.some(item => item._id === productId);
      },
      
      getWishlistCount: () => {
        const { wishlistItems } = get();
        return wishlistItems.length;
      }
    }),
    {
      name: 'wishlist-storage',
    }
  )
);

export default useWishlistStore;