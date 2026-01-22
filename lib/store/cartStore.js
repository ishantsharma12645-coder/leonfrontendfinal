import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { toast } from '@/hooks/use-toast';

// Helper function to get valid auth token with expiry check
const getValidAuthToken = () => {
  if (typeof window === 'undefined') return null;

  // Try localStorage first
  const localStorageToken = localStorage.getItem('auth_token');
  if (!localStorageToken) return null;

  // Check token expiry
  try {
    const payload = JSON.parse(atob(localStorageToken.split('.')[1]));
    const expiry = payload.exp * 1000;

    if (Date.now() >= expiry) {
      // Token expired, logout user and redirect
      const authStore = require('./authStore').default;
      authStore.getState().logout();
      toast({ title: 'Session expired. Please login again.' });

      // Redirect to login page
      if (typeof window !== 'undefined') {
        window.location.href = '/auth';
      }
      return null;
    }

    return localStorageToken;
  } catch (error) {
    // Invalid token, logout user
    const authStore = require('./authStore').default;
    authStore.getState().logout();
    return null;
  }
};

const useCartStore = create(
  persist(
    (set, get) => ({
      cart: null,
      guestCart: [], // Guest cart for non-authenticated users (localStorage only)
      guestAppliedCoupon: null, // Guest coupon data (client-side only)
      loading: false,
      error: null,
      syncing: false,
      warnings: [],
      validationIssues: [],
      isValidating: false,
      availableCoupons: [],
      loadingCoupons: false,

      // Fetch cart from backend with token expiry check
      fetchCart: async () => {
        try {
          set({ loading: true, error: null });

          const token = getValidAuthToken();
          if (!token) {
            set({ loading: false, cart: null });
            return { success: false, error: 'Session expired. Please login again.' };
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to fetch cart');
          }

          // Handle warnings from hybrid SKU system
          if (data.data?.warnings?.length > 0) {
            data.data.warnings.forEach(warning => toast({ title: warning }));
          }

          set({
            cart: data.data,
            loading: false,
            error: null,
            warnings: data.data?.warnings || []
          });

          console.log('🛒 Cart fetched:', data.data);
          return { success: true, data: data.data };
        } catch (error) {
          console.error('Fetch cart error:', error);
          set({
            loading: false,
            error: error.message,
            cart: null
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          }

          return { success: false, error: error.message };
        }
      },

      // Add to guest cart (for non-authenticated users) - localStorage only
      addToGuestCart: (productId, quantity, productData, variantId = null) => {
        const guestCart = get().guestCart || [];
        
        // Check if item with same product and variant already exists
        const existingItemIndex = guestCart.findIndex(
          item => item.productId === productId && item.variantId === variantId
        );

        let updatedGuestCart;
        if (existingItemIndex > -1) {
          // Update existing item quantity
          updatedGuestCart = [...guestCart];
          updatedGuestCart[existingItemIndex].quantity += quantity;
        } else {
          // Add new item
          updatedGuestCart = [...guestCart, {
            productId,
            variantId,
            quantity,
            productData, // Store product data for display
            addedAt: new Date().toISOString()
          }];
        }

        set({ guestCart: updatedGuestCart });
        toast({ title: 'Added to bag!' });
        console.log('🛒 Guest cart updated:', updatedGuestCart);
        
        return { success: true, isGuestCart: true };
      },

      // Sync guest cart with backend after login
      syncGuestCart: async () => {
        const { guestCart } = get();
        
        console.log('🔄 syncGuestCart called, items:', guestCart?.length || 0);
        
        // No guest items to sync
        if (!guestCart || guestCart.length === 0) {
          console.log('✅ No guest cart items to sync');
          return { success: true };
        }

        const token = getValidAuthToken();
        if (!token) {
          console.log('❌ No token, cannot sync guest cart');
          return { success: false };
        }

        console.log('🔄 Syncing guest cart items:', guestCart.length);
        set({ syncing: true });

        try {
          let successCount = 0;
          let failedCount = 0;

          // Add all guest items to backend cart using existing addToCart logic
          for (const item of guestCart) {
            try {
              // Don't use addToCart as it will call addToGuestCart for non-auth
              // Instead, directly call backend API
              const requestBody = {
                productId: item.productId,
                quantity: parseInt(item.quantity)
              };

              if (item.variantId) {
                requestBody.variantId = item.variantId;
              }

              const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/items`, {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
              });

              if (response.ok) {
                successCount++;
              } else {
                failedCount++;
                console.warn('Failed to sync item:', item.productId);
              }
            } catch (error) {
              failedCount++;
              console.error('Error syncing guest cart item:', error);
            }
          }

          // Clear guest cart after sync attempt
          set({ guestCart: [], syncing: false });
          
          // Fetch updated cart from backend
          await get().fetchCart();
          
          if (successCount > 0) {
            toast({ 
              title: `${successCount} ${successCount === 1 ? 'item' : 'items'} added to your cart!` 
            });
          }
          
          console.log(`✅ Guest cart synced: ${successCount} success, ${failedCount} failed`);
          return { success: true, synced: successCount, failed: failedCount };
        } catch (error) {
          console.error('Guest cart sync error:', error);
          set({ syncing: false });
          return { success: false, error: error.message };
        }
      },

      // Get guest cart count (for header display)
      getGuestCartCount: () => {
        const guestCart = get().guestCart || [];
        return guestCart.reduce((total, item) => total + item.quantity, 0);
      },

      // Check if product is in guest cart
      isProductInGuestCart: (productId, variantId = null) => {
        const guestCart = get().guestCart || [];
        if (variantId) {
          return guestCart.some(item => 
            item.productId === productId && item.variantId === variantId
          );
        }
        return guestCart.some(item => item.productId === productId);
      },

      // Get guest cart items by product ID
      getGuestCartItemsByProductId: (productId) => {
        const guestCart = get().guestCart || [];
        return guestCart.filter(item => item.productId === productId);
      },

      // Get specific guest cart item
      getGuestCartItem: (productId, variantId = null) => {
        const guestCart = get().guestCart || [];
        return guestCart.find(item => 
          item.productId === productId && item.variantId === variantId
        );
      },

      // Update guest cart item quantity
      updateGuestCartItem: (productId, variantId, newQuantity) => {
        const guestCart = get().guestCart || [];
        
        if (newQuantity <= 0) {
          // Remove item if quantity is 0 or negative
          return get().removeGuestCartItem(productId, variantId);
        }
        
        const itemIndex = guestCart.findIndex(
          item => item.productId === productId && item.variantId === variantId
        );
        
        if (itemIndex > -1) {
          const updatedGuestCart = [...guestCart];
          updatedGuestCart[itemIndex].quantity = newQuantity;
          set({ guestCart: updatedGuestCart });
          console.log('🛒 Guest cart quantity updated:', updatedGuestCart);
          return { success: true };
        }
        
        return { success: false, error: 'Item not found in guest cart' };
      },

      // Remove item from guest cart
      removeGuestCartItem: (productId, variantId = null) => {
        const guestCart = get().guestCart || [];
        
        const updatedGuestCart = guestCart.filter(
          item => !(item.productId === productId && item.variantId === variantId)
        );
        
        set({ guestCart: updatedGuestCart });
        console.log('🛒 Guest cart item removed:', updatedGuestCart);
        return { success: true };
      },

      // Add item to cart with token expiry check
      addToCart: async (productId, quantity = 1, productData = null, variantId = null) => {
        const token = getValidAuthToken();
        
        console.log('🔍 addToCart called:', { productId, quantity, variantId, hasToken: !!token });
        
        // If not authenticated, add to guest cart (localStorage)
        if (!token) {
          console.log('👤 No token - adding to guest cart');
          return get().addToGuestCart(productId, quantity, productData, variantId);
        }

        console.log('✅ Token found - adding to backend cart');
        // Validate stock before adding (using productData if available to avoid extra network request)
        const stockValidation = get().validateStockLocal(productId, variantId, quantity, productData);
        if (!stockValidation.valid) {
          toast({ title: stockValidation.message });
          return { success: false, error: stockValidation.message };
        }

        // Save previous state for rollback
        const previousCart = get().cart;

        // OPTIMISTIC UPDATE - immediately update UI
        const currentCart = get().cart || { items: [], itemCount: 0, subtotal: 0, total: 0 };

        // Check if same product with same variant already exists in cart
        const existingItemIndex = currentCart.items?.findIndex(
          item => item.productId?._id === productId && item.variant?._id === variantId
        );

        let optimisticCart;
        if (existingItemIndex > -1) {
          // Item exists, update quantity
          const updatedItems = [...currentCart.items];
          const existingItem = updatedItems[existingItemIndex];
          const newQuantity = existingItem.quantity + quantity;

          updatedItems[existingItemIndex] = {
            ...existingItem,
            quantity: newQuantity,
            itemTotal: existingItem.priceAtAdd * newQuantity
          };

          const newSubtotal = currentCart.subtotal + (existingItem.priceAtAdd * quantity);
          const newTax = Math.round(newSubtotal * 0.085 * 100) / 100;

          optimisticCart = {
            ...currentCart,
            items: updatedItems,
            itemCount: currentCart.itemCount + quantity,
            subtotal: newSubtotal,
            tax: newTax,
            total: newSubtotal + newTax + (currentCart.shippingCost || 0) - (currentCart.discountAmount || 0)
          };
        } else {
          // New item - create temporary item
          const variantPrice = variantId
            ? productData?.variants?.find(v => v._id === variantId)?.price
            : productData?.price;

          const priceAtAdd = variantPrice || productData?.price || 0;
          const variantData = variantId
            ? productData?.variants?.find(v => v._id === variantId)
            : null;

          const tempItem = {
            _id: `temp_${Date.now()}`,
            productId: productData || { _id: productId },
            variant: variantData ? {
              _id: variantData._id,
              colorName: variantData.colorName,
              hexCode: variantData.hexCode,
              price: variantData.price,
              images: variantData.images || [],
              stockQuantity: variantData.stockQuantity
            } : null,
            quantity: quantity,
            priceAtAdd: priceAtAdd,
            itemTotal: priceAtAdd * quantity
          };

          const newSubtotal = (currentCart.subtotal || 0) + (priceAtAdd * quantity);
          const newTax = Math.round(newSubtotal * 0.085 * 100) / 100;

          optimisticCart = {
            ...currentCart,
            items: [...(currentCart.items || []), tempItem],
            itemCount: (currentCart.itemCount || 0) + quantity,
            subtotal: newSubtotal,
            tax: newTax,
            total: newSubtotal + newTax + (currentCart.shippingCost || 0) - (currentCart.discountAmount || 0)
          };
        }

        // Immediately update UI
        set({ cart: optimisticCart, error: null });
        toast({ title: 'Item added to cart!' });

        // Sync with backend in background
        set({ syncing: true });
        try {
          // Prepare request body with variantId
          const requestBody = {
            productId,
            quantity: parseInt(quantity)
          };

          // Add variantId if provided
          if (variantId) {
            requestBody.variantId = variantId;
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/items`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody),
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to add item to cart');
          }

          // Update with real data from server
          set({
            cart: data.data,
            syncing: false,
            error: null
          });

          console.log('✅ Item added to cart:', data.data);
          return { success: true, data: data.data };
        } catch (error) {
          console.error('Add to cart error:', error);
          // ROLLBACK on error
          set({
            cart: previousCart,
            syncing: false,
            error: error.message
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to add item to cart' });
          }

          return { success: false, error: error.message };
        }
      },

      // Local stock validation using already-available product data (no network request)
      validateStockLocal: (productId, variantId = null, quantity = 1, productData = null) => {
        // First, check current cart items
        const currentCart = get().cart;
        const existingCartQuantity = currentCart?.items
          ?.filter(item => item.productId._id === productId && item.variant?._id === variantId)
          .reduce((total, item) => total + item.quantity, 0) || 0;

        const totalRequestedQuantity = existingCartQuantity + quantity;

        // Use the productData that's already available from the component
        if (!productData) {
          // If no product data, allow the request - backend will validate
          return { valid: true, availableStock: Infinity };
        }

        let availableStock;

        if (variantId) {
          // Check variant-specific stock
          const variant = productData.variants?.find(v => v._id === variantId);
          if (!variant) {
            return { valid: false, message: 'Variant not found' };
          }
          availableStock = variant.stockQuantity || 0;
        } else {
          // Check product-level stock
          availableStock = productData.stockQuantity || 0;
        }

        if (availableStock === 0) {
          return {
            valid: false,
            message: 'This item is out of stock'
          };
        }

        if (totalRequestedQuantity > availableStock) {
          return {
            valid: false,
            message: 'You have reached the maximum available quantity for this item.'
          };
        }

        return { valid: true, availableStock };
      },

      // Validate stock with network request (kept for cases where fresh data is needed, like updateCartItem)
      validateStock: async (productId, variantId = null, requestedQuantity = 1) => {
        try {
          // Fetch latest product data to get current stock
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/products/${productId}`);
          const data = await response.json();

          if (!response.ok) {
            throw new Error('Failed to fetch product data');
          }

          const product = data.data;
          let availableStock;

          if (variantId) {
            // Check variant-specific stock
            const variant = product.variants?.find(v => v._id === variantId);
            if (!variant) {
              return { valid: false, message: 'Variant not found' };
            }
            availableStock = variant.stockQuantity || 0;
          } else {
            // Check product-level stock
            availableStock = product.stockQuantity || 0;
          }

          if (availableStock === 0) {
            return {
              valid: false,
              message: 'This item is out of stock'
            };
          }

          // Check if requested quantity exceeds available stock
          if (requestedQuantity > availableStock) {
            return {
              valid: false,
              message: 'You have reached the maximum available quantity for this item.'
            };
          }

          return { valid: true, availableStock };
        } catch (error) {
          console.error('Stock validation error:', error);
          return { valid: false, message: 'Failed to validate stock' };
        }
      },

      // Update item quantity with token expiry check
      updateCartItem: async (itemId, newQuantity) => {
        const token = getValidAuthToken();
        if (!token) {
          toast({ title: 'Session expired. Please login again.' });
          return { success: false, error: 'Session expired' };
        }

        if (newQuantity < 1) {
          return get().removeCartItem(itemId);
        }

        // Get current item to validate stock
        const currentCart = get().cart;
        const currentItem = currentCart?.items?.find(item => item._id === itemId);
        if (!currentItem) {
          return { success: false, error: 'Item not found in cart' };
        }

        // Validate stock for the NEW quantity only
        const stockValidation = await get().validateStock(
          currentItem.productId._id,
          currentItem.variant?._id,
          newQuantity
        );

        if (!stockValidation.valid) {
          toast({ title: stockValidation.message });
          return { success: false, error: stockValidation.message };
        }

        // Save previous state for rollback
        const previousCart = get().cart;

        // OPTIMISTIC UPDATE - immediately update UI
        if (currentCart && currentCart.items) {
          const itemIndex = currentCart.items.findIndex(item => item._id === itemId);
          if (itemIndex > -1) {
            const oldQuantity = currentCart.items[itemIndex].quantity;
            const quantityDiff = newQuantity - oldQuantity;
            const updatedItems = [...currentCart.items];
            const itemPrice = updatedItems[itemIndex].priceAtAdd || 0;

            updatedItems[itemIndex] = {
              ...updatedItems[itemIndex],
              quantity: newQuantity,
              itemTotal: itemPrice * newQuantity
            };

            // Calculate new totals
            const newSubtotal = updatedItems.reduce((sum, item) => sum + (item.itemTotal || 0), 0);
            const newTax = Math.round(newSubtotal * 0.085 * 100) / 100;

            const optimisticCart = {
              ...currentCart,
              items: updatedItems,
              itemCount: currentCart.itemCount + quantityDiff,
              subtotal: newSubtotal,
              tax: newTax,
              total: newSubtotal + newTax + (currentCart.shippingCost || 0) - (currentCart.discountAmount || 0)
            };

            // Immediately update UI
            set({ cart: optimisticCart, error: null });
          }
        }

        // Sync with backend in background
        set({ syncing: true });
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/items/${itemId}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              quantity: parseInt(newQuantity)
            }),
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to update cart item');
          }

          // Update with real data from server
          set({
            cart: data.data,
            syncing: false,
            error: null
          });

          return { success: true, data: data.data };
        } catch (error) {
          console.error('Update cart item error:', error);
          // ROLLBACK on error
          set({
            cart: previousCart,
            syncing: false,
            error: error.message
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to update cart' });
          }

          return { success: false, error: error.message };
        }
      },

      // Remove item from cart with token expiry check
      removeCartItem: async (itemId) => {
        const token = getValidAuthToken();
        if (!token) {
          toast({ title: 'Session expired. Please login again.' });
          return { success: false, error: 'Session expired' };
        }

        // Save previous state for rollback
        const previousCart = get().cart;

        // OPTIMISTIC UPDATE - immediately update UI
        const currentCart = get().cart;
        if (currentCart && currentCart.items) {
          const itemToRemove = currentCart.items.find(item => item._id === itemId);
          if (itemToRemove) {
            const updatedItems = currentCart.items.filter(item => item._id !== itemId);
            const removedQuantity = itemToRemove.quantity || 1;

            // Recalculate totals from scratch for accuracy
            const newSubtotal = updatedItems.reduce((sum, item) => sum + (item.itemTotal || 0), 0);
            const newTax = Math.round(newSubtotal * 0.085 * 100) / 100;

            const optimisticCart = {
              ...currentCart,
              items: updatedItems,
              itemCount: Math.max(0, currentCart.itemCount - removedQuantity),
              subtotal: newSubtotal,
              tax: newTax,
              total: newSubtotal + newTax + (currentCart.shippingCost || 0) - (currentCart.discountAmount || 0)
            };

            // Immediately update UI
            set({ cart: optimisticCart, error: null });
            toast({ title: 'Item removed from cart!' });
          }
        }

        // Sync with backend in background
        set({ syncing: true });
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/items/${itemId}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to remove item from cart');
          }

          // Update with real data from server
          set({
            cart: data.data,
            syncing: false,
            error: null
          });

          return { success: true, data: data.data };
        } catch (error) {
          console.error('Remove cart item error:', error);
          // ROLLBACK on error
          set({
            cart: previousCart,
            syncing: false,
            error: error.message
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to remove item from cart' });
          }

          return { success: false, error: error.message };
        }
      },

      // Clear entire cart with token expiry check
      clearCart: async () => {
        try {
          set({ loading: true, error: null });

          const token = getValidAuthToken();
          if (!token) {
            toast({ title: 'Session expired. Please login again.' });
            set({ loading: false });
            return { success: false, error: 'Session expired' };
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to clear cart');
          }

          // IMMEDIATE STATE UPDATE
          set({
            cart: data.data,
            loading: false,
            error: null
          });

          return { success: true, data: data.data };
        } catch (error) {
          console.error('Clear cart error:', error);
          set({
            loading: false,
            error: error.message
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to clear cart' });
          }

          return { success: false, error: error.message };
        }
      },

      // Apply coupon with token expiry check
      // Apply coupon for guest users (client-side only)
      applyGuestCoupon: (couponCode) => {
        try {
          const { guestCart, availableCoupons } = get();
          const code = couponCode.trim().toUpperCase();
          
          // Find coupon in available coupons
          const coupon = availableCoupons.find(c => c.code === code);
          
          if (!coupon) {
            toast({ title: 'Invalid coupon code' });
            return { success: false, error: 'Invalid coupon code' };
          }
          
          // Calculate guest cart subtotal
          const subtotal = guestCart.reduce((sum, item) => {
            const product = item.productData;
            const variant = product?.variants?.find(v => v._id === item.variantId);
            const price = variant?.price || product?.price || 0;
            return sum + (price * item.quantity);
          }, 0);
          
          // Check minimum order value
          if (coupon.minOrderValue > 0 && subtotal < coupon.minOrderValue) {
            toast({ title: `Minimum order value is $${coupon.minOrderValue}` });
            return { success: false, error: `Minimum order value is $${coupon.minOrderValue}` };
          }
          
          // Store applied coupon
          set({ guestAppliedCoupon: coupon });
          toast({ title: 'Coupon applied successfully!' });
          
          return { success: true, data: coupon };
        } catch (error) {
          toast({ title: error.message || 'Failed to apply coupon' });
          return { success: false, error: error.message };
        }
      },
      
      // Remove guest coupon
      removeGuestCoupon: () => {
        set({ guestAppliedCoupon: null });
        toast({ title: 'Coupon removed' });
      },

      applyCoupon: async (couponCode) => {
        try {
          set({ loading: true, error: null });

          const token = getValidAuthToken();
          if (!token) {
            toast({ title: 'Session expired. Please login again.' });
            set({ loading: false });
            return { success: false, error: 'Session expired' };
          }

          const code = couponCode.trim().toUpperCase();
          console.log('🎟️ Applying coupon:', code);

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/coupon`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ couponCode: code }),
          });

          const data = await response.json();
          console.log('🎟️ Coupon API response:', response.status, data);

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            // Use the exact error message from backend
            const errorMsg = data.message || data.error || 'Invalid coupon code';
            throw new Error(errorMsg);
          }

          // IMMEDIATE STATE UPDATE - handle different response structures
          const cartData = data.data?.cart || data.data;
          set({
            cart: cartData,
            loading: false,
            error: null
          });

          toast({ title: 'Coupon applied successfully!' });
          return { success: true, data: cartData };
        } catch (error) {
          console.error('Apply coupon error:', error);
          set({
            loading: false,
            error: error.message
          });

          if (!error.message.includes('Session expired')) {
            toast({ title: error.message || 'Failed to apply coupon' });
          }

          return { success: false, error: error.message };
        }
      },

      // Remove coupon with token expiry check
      removeCoupon: async () => {
        try {
          set({ loading: true, error: null });

          const token = getValidAuthToken();
          if (!token) {
            toast({ title: 'Session expired. Please login again.' });
            set({ loading: false });
            return { success: false, error: 'Session expired' };
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/coupon`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              // Token expired
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to remove coupon');
          }

          // IMMEDIATE STATE UPDATE
          set({
            cart: data.data,
            loading: false,
            error: null
          });

          toast({ title: 'Coupon removed successfully!' });
          return { success: true, data: data.data };
        } catch (error) {
          console.error('Remove coupon error:', error);
          set({
            loading: false,
            error: error.message
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to remove coupon' });
          }

          return { success: false, error: error.message };
        }
      },

      // Fetch available coupons with eligibility check
      fetchAvailableCoupons: async (cartValue = null) => {
        try {
          set({ loadingCoupons: true });

          const token = getValidAuthToken();

          // Use cart subtotal if cartValue not provided
          const currentCart = get().cart;
          const value = cartValue ?? currentCart?.subtotal ?? 0;

          // Prepare headers - add auth token only if available
          const headers = {
            'Content-Type': 'application/json',
          };
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }

          const response = await fetch(
            `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/coupons/available?cartValue=${value}`,
            {
              method: 'GET',
              headers,
            }
          );

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401 && token) {
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to fetch coupons');
          }

          set({
            availableCoupons: data.data?.coupons || [],
            loadingCoupons: false
          });

          console.log('🎟️ Available coupons fetched:', data.data);
          return { success: true, data: data.data };
        } catch (error) {
          console.error('Fetch coupons error:', error);
          set({
            loadingCoupons: false,
            availableCoupons: []
          });
          return { success: false, error: error.message };
        }
      },

      // Get cart count for header (local state)
      getCartCount: () => {
        const cart = get().cart;
        const count = cart ? cart.itemCount : 0;
        return count;
      },

      // Fetch cart count from API (optimized for header badge)
      fetchCartCount: async () => {
        try {
          const token = getValidAuthToken();
          if (!token) {
            return { success: false, count: 0 };
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/count`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              const authStore = require('./authStore').default;
              authStore.getState().logout();
            }
            throw new Error(data.message || 'Failed to fetch cart count');
          }

          // Update cart itemCount in state
          const currentCart = get().cart;
          if (currentCart) {
            set({
              cart: { ...currentCart, itemCount: data.data.count }
            });
          }

          console.log('🔢 Cart count fetched:', data.data.count);
          return { success: true, count: data.data.count };
        } catch (error) {
          console.error('Fetch cart count error:', error);
          return { success: false, count: 0, error: error.message };
        }
      },

      // Validate cart before checkout - using backend batch endpoint
      validateCart: async () => {
        try {
          set({ isValidating: true, validationIssues: [] });

          const token = getValidAuthToken();
          if (!token) {
            toast({ title: 'Session expired. Please login again.' });
            set({ isValidating: false });
            return { success: false, valid: false, error: 'Session expired' };
          }

          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/cart/validate`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await response.json();

          if (!response.ok) {
            if (response.status === 401) {
              const authStore = require('./authStore').default;
              authStore.getState().logout();
              throw new Error('Session expired. Please login again.');
            }
            throw new Error(data.message || 'Failed to validate cart');
          }

          const { valid, issues, cart: validatedCart } = data.data;

          // Update cart with validated data and handle issues
          set({
            cart: validatedCart || get().cart, // Fallback to current if null
            isValidating: false,
            validationIssues: issues || []
          });

          // Show validation issues to user
          if (!valid && issues?.length > 0) {
            issues.forEach(issue => {
              if (issue.type === 'insufficient_stock') {
                toast({ title: issue.message });
              } else if (issue.type === 'product_unavailable') {
                toast({ title: issue.message });
              } else {
                toast({ title: issue.message });
              }
            });
            console.log('⚠️ Cart validation issues:', issues);
          } else {
            console.log('✅ Cart validation successful');
          }

          return { success: true, valid, issues, cart: validatedCart };
        } catch (error) {
          console.error('Validate cart error:', error);
          set({
            isValidating: false,
            validationIssues: []
          });

          if (error.message.includes('Session expired')) {
            toast({ title: 'Session expired. Please login again.' });
          } else {
            toast({ title: error.message || 'Failed to validate cart' });
          }

          return { success: false, valid: false, error: error.message };
        }
      },

      // Clear validation issues
      clearValidationIssues: () => set({ validationIssues: [] }),

      // Clear warnings
      clearWarnings: () => set({ warnings: [] }),

      // Check if product with specific variant is in cart
      isProductInCart: (productId, variantId = null) => {
        const cart = get().cart;
        if (!cart || !cart.items) return false;

        if (variantId) {
          return cart.items.some(item =>
            item.productId._id === productId && item.variant?._id === variantId
          );
        }

        return cart.items.some(item => item.productId._id === productId);
      },

      // Get cart item by product ID and variant ID
      getCartItemByProductId: (productId, variantId = null) => {
        const cart = get().cart;
        if (!cart || !cart.items) return null;

        if (variantId) {
          return cart.items.find(item =>
            item.productId._id === productId && item.variant?._id === variantId
          );
        }

        return cart.items.find(item => item.productId._id === productId);
      },

      // Get all cart items for a product (all variants)
      getCartItemsByProductId: (productId) => {
        const cart = get().cart;
        if (!cart || !cart.items) return [];
        return cart.items.filter(item => item.productId._id === productId);
      },

      // Remove cart items for specific product variants
      removeCartItemsByProductVariants: async (productId, variantIdsToRemove = []) => {
        try {
          const token = getValidAuthToken();
          if (!token) {
            toast({ title: 'Session expired. Please login again.' });
            return { success: false, error: 'Session expired' };
          }

          const currentCart = get().cart;
          if (!currentCart || !currentCart.items) {
            return { success: false, error: 'No cart found' };
          }

          // Filter out items that need to be removed
          const itemsToRemove = currentCart.items.filter(item =>
            item.productId._id === productId &&
            (variantIdsToRemove.length === 0 || variantIdsToRemove.includes(item.variant?._id))
          );

          // Remove each item sequentially
          for (const item of itemsToRemove) {
            await get().removeCartItem(item._id);
          }

          return { success: true };
        } catch (error) {
          console.error('Remove cart items by variants error:', error);
          return { success: false, error: error.message };
        }
      },

      // Clear error
      clearError: () => set({ error: null }),

      // Initialize cart when user logs in
      initializeCart: async () => {
        const token = getValidAuthToken();
        if (token) {
          await get().fetchCart();
        }
      },

      // Clear cart data on logout
      clearCartData: () => {
        set({
          cart: null,
          guestCart: [], // Clear guest cart on logout
          warnings: [],
          validationIssues: [],
          isValidating: false,
          availableCoupons: [],
          loadingCoupons: false
        });
        console.log('🛒 Cart data cleared on logout');
      }
    }),
    {
      name: 'cart-storage',
    }
  )
);

export default useCartStore;