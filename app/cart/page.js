"use client";
import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import useAuthStore from "../../lib/store/authStore";
import useCartStore from "../../lib/store/cartStore";
import {
  ShoppingCart,
  Package,
  ArrowLeft,
  Trash2,
  Truck,
  Shield,
  CreditCard,
  Tag,
  X,
  Plus,
  Minus,
  Check,
  AlertTriangle,
  RefreshCw,
  Ticket,
  ChevronDown,
  ChevronUp,
  Gift,
  Percent,
  Lock
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function CartPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const {
    cart,
    guestCart,
    guestAppliedCoupon,
    loading,
    syncing,
    fetchCart,
    updateCartItem,
    removeCartItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    applyGuestCoupon,
    removeGuestCoupon,
    validateCart,
    validationIssues,
    isValidating,
    clearValidationIssues,
    warnings,
    fetchAvailableCoupons,
    availableCoupons,
    loadingCoupons,
    syncGuestCart
  } = useCartStore();

  const [promoCode, setPromoCode] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [showCoupons, setShowCoupons] = useState(false);
  const [applyingCouponId, setApplyingCouponId] = useState(null);

  // Local loading state to ensure loader appears on initial mount
  const [initialLoading, setInitialLoading] = useState(true);

  // Loading states for individual items
  const [updatingItems, setUpdatingItems] = useState(new Set());
  const [removingItems, setRemovingItems] = useState(new Set());

  useEffect(() => {
    const initCart = async () => {
      if (isAuthenticated()) {
        try {
          await fetchCart();
        } catch (error) {
          console.error("Failed to fetch cart on mount:", error);
        }
      }
      // Ensure we turn off initial loading after attempt
      setInitialLoading(false);
    };

    initCart();

    // Clear validation issues when component unmounts
    return () => clearValidationIssues();
  }, [isAuthenticated, fetchCart, clearValidationIssues]);

  // Fetch available coupons when cart subtotal changes
  useEffect(() => {
    if (isAuthenticated() && cart?.subtotal > 0 && !cart?.appliedCoupon) {
      fetchAvailableCoupons(cart.subtotal);
    } else if (!isAuthenticated() && guestCart?.length > 0 && !guestAppliedCoupon) {
      // Calculate guest cart subtotal and fetch coupons
      const guestSubtotal = guestCart.reduce((sum, item) => {
        const product = item.productData;
        const variant = product?.variants?.find(v => v._id === item.variantId);
        const price = variant?.price || product?.price || 0;
        return sum + (price * item.quantity);
      }, 0);
      if (guestSubtotal > 0) {
        fetchAvailableCoupons(guestSubtotal);
      }
    }
  }, [isAuthenticated, cart?.subtotal, cart?.appliedCoupon, guestCart, guestAppliedCoupon, fetchAvailableCoupons]);

  // FIXED: Quantity handlers with proper stock validation

  // Validate coupon when cart changes - prevent negative totals and minimum order violations
  useEffect(() => {
    
    if (!cart?.appliedCoupon) return;

    const preDiscountTotal = (cart?.subtotal || 0) + (cart?.tax || 0) + (cart?.shippingCost || 0);
    const discountAmount = cart?.discountAmount || 0;
    const finalTotal = cart?.total || 0;

    // Check for minimum order value violation
    if (cart?.appliedCoupon?.minOrderValue && cart?.subtotal < cart.appliedCoupon.minOrderValue) {
      toast({ title: `Coupon removed: Order must be at least $${cart.appliedCoupon.minOrderValue}` });
      removeCoupon();
      return;
    }

    // Check for negative total (discount too large)
    if (finalTotal < 0 || discountAmount > preDiscountTotal) {
      toast({ title: `Coupon removed: Discount exceeds cart value`});
      removeCoupon();
      return;
    }
  }, [cart?.subtotal, cart?.total, cart?.discountAmount, cart?.tax, cart?.shippingCost, cart?.appliedCoupon, removeCoupon]);

  const handleIncreaseQuantity = async (itemId, currentQuantity) => {
    if (updatingItems.has(itemId)) return;

    const newQuantity = currentQuantity + 1;

    // Get the item to check stock
    const currentItem = cart?.items?.find(item => item._id === itemId);
    if (!currentItem) return;

    // Check available stock for this variant
    const availableStock = currentItem.variant?.stockQuantity || currentItem.productId?.stockQuantity || 0;

    // FIXED: Check if new quantity exceeds available stock
    if (newQuantity > availableStock) {
      toast({ title: 'You have reached the maximum available quantity for this item.' });
      return;
    }

    // Add to updating set
    setUpdatingItems(prev => new Set(prev).add(itemId));

    try {
      await updateCartItem(itemId, newQuantity);
    } catch (error) {
      console.error('Increase quantity error:', error);
      toast({ title: 'Failed to update quantity' });
    } finally {
      // Remove from updating set
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleDecreaseQuantity = async (itemId, currentQuantity) => {
    if (updatingItems.has(itemId)) return;

    const newQuantity = currentQuantity - 1;

    if (newQuantity === 0) {
      // Remove item
      setRemovingItems(prev => new Set(prev).add(itemId));
      try {
        await removeCartItem(itemId);
      } catch (error) {
        console.error('Remove item error:', error);
        toast({ title: 'Failed to remove item' });
      } finally {
        setRemovingItems(prev => {
          const newSet = new Set(prev);
          newSet.delete(itemId);
          return newSet;
        });
      }
      return;
    }

    // Update quantity
    setUpdatingItems(prev => new Set(prev).add(itemId));

    try {
      await updateCartItem(itemId, newQuantity);
    } catch (error) {
      console.error('Decrease quantity error:', error);
      toast({ title: 'Failed to update quantity' });
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleRemoveItem = async (itemId) => {
    if (removingItems.has(itemId)) return;

    setRemovingItems(prev => new Set(prev).add(itemId));

    try {
      await removeCartItem(itemId);
      toast({ title: 'Item removed from cart' });
    } catch (error) {
      console.error('Remove item error:', error);
      toast({ title: 'Failed to remove item' });
    } finally {
      setRemovingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleClearCart = async () => {
    if (confirm("Are you sure you want to clear your entire cart?")) {
      try {
        await clearCart();
        toast({ title: 'Cart cleared successfully' });
      } catch (error) {
        console.error('Clear cart error:', error);
        toast({ title: 'Failed to clear cart' });
      }
    }
  };

  const handleApplyCoupon = async () => {
    if (!promoCode.trim()) {
      toast({ title: "Please enter a promo code" });
      return;
    }

    setApplyingCoupon(true);
    try {
      const result = await applyCoupon(promoCode.trim());
      if (result.success) {
        setPromoCode("");
        setShowCoupons(false);
      }
    } catch (error) {
      // Error handled in store
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    await removeCoupon();
  };

  // Apply coupon from available coupons list
  const handleApplyCouponFromList = async (couponCode) => {
    if (applyingCouponId) return;

    console.log('🎟️ Applying coupon from list:', couponCode);
    setApplyingCouponId(couponCode);
    try {
      const result = await applyCoupon(couponCode);
      console.log('🎟️ Apply result:', result);
      if (result.success) {
        setShowCoupons(false);
        // Refresh available coupons after applying
        await fetchAvailableCoupons(cart?.subtotal || 0);
      }
    } catch (error) {
      console.error('Apply coupon error:', error);
    } finally {
      setApplyingCouponId(null);
    }
  };

  // Toggle coupons panel and refresh list
  const handleToggleCoupons = async () => {
    if (!showCoupons && !cart?.appliedCoupon) {
      await fetchAvailableCoupons(cart?.subtotal || 0);
    }
    setShowCoupons(!showCoupons);
  };

  // Handle checkout with cart validation
  const handleCheckout = async () => {
    // GUEST USER FLOW - Redirect to login with intent to checkout
    if (!isAuthenticated()) {
      // Set flag in sessionStorage to trigger sync after login
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('pendingCheckout', 'true');
      }
      toast({ title: 'Please login to checkout' });
      router.push('/auth');
      return;
    }

    // AUTHENTICATED USER FLOW - Validate and proceed
    setIsCheckingOut(true);

    try {
      // Validate cart before proceeding to checkout
      const result = await validateCart();

      if (!result.success) {
        toast({ title: 'Failed to validate cart. Please try again.' });
        return;
      }

      if (!result.valid) {
        toast({ title: 'Please resolve cart issues before checkout.' });
        return;
      }

      // Cart is valid, proceed to checkout
      toast({ title: 'Cart validated! Proceeding to checkout...' });
      router.push('/order/overview');

    } catch (error) {
      console.error('Checkout error:', error);
      toast({ title: 'Something went wrong. Please try again.' });
    } finally {
      setIsCheckingOut(false);
    }
  };

  // Check if an item has validation issues
  const getItemValidationIssue = (itemId) => {
    if (!validationIssues?.length) return null;
    const cart = useCartStore.getState().cart;
    const item = cart?.items?.find(i => i._id === itemId);
    if (!item) return null;

    return validationIssues.find(issue =>
      issue.productName === item.productId?.title &&
      (!item.variant || issue.color === item.variant?.colorName)
    );
  };

  // Get cart item image - prioritize variant images
  const getCartItemImage = (cartItem) => {
    // First check if cart item has variant with images
    if (cartItem.variant && cartItem.variant.images && cartItem.variant.images.length > 0) {
      return cartItem.variant.images[0];
    }

    // Then check if product has variants with images
    if (cartItem.productId.variants && cartItem.productId.variants.length > 0) {
      const firstVariant = cartItem.productId.variants[0];
      if (firstVariant.images && firstVariant.images.length > 0) {
        return firstVariant.images[0];
      }
    }

    // Then check product level images
    if (cartItem.productId.images && cartItem.productId.images.length > 0) {
      return cartItem.productId.images[0];
    }

    // Fallback images based on category
    const fallbackImages = {
      'Handbags': '/images/product1.png',
      'Handbag': '/images/product1.png',
      'Shoulder Bags': '/images/product2.png',
      'Tote Bags': '/images/product3.png',
      'Clutches': '/images/product4.png',
      'Clutch': '/images/product4.png',
      'Evening': '/images/product3.png',
      'Travel': '/images/product4.png',
      'Travel Bags': '/images/product4.png',
      'Accessories': '/images/product1.png'
    };

    return fallbackImages[cartItem.productId.category] || '/images/product1.png';
  };

  // Get display price - use variant price if available
  const getDisplayPrice = (cartItem) => {
    return cartItem.variant?.price || cartItem.priceAtAdd || cartItem.productId.price || 0;
  };

  // Get available stock for cart item
  const getAvailableStock = (cartItem) => {
    return cartItem.variant?.stockQuantity || cartItem.productId?.stockQuantity || 0;
  };

  const formatPrice = (price) => {
    return `$${price?.toLocaleString() || '0'}`;
  };

  if (loading && !cart) {
    return (
      <div className="min-h-screen bg-white text-gray-900 font-sans">
        <Header hideCategories={true} />
        <div className="pt-16">
          <Loader text="Loading your cart..." />
        </div>
        <Footer />
      </div>
    );
  }

  const cartItems = cart?.items || [];
  const hasItems = cartItems.length > 0;
  
  // Guest cart support
  const guestCartItems = guestCart || [];
  const hasGuestItems = guestCartItems.length > 0;
  const isGuest = !isAuthenticated();
  const displayHasItems = isGuest ? hasGuestItems : hasItems;

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <Header hideCategories={true} />

      <div className="pt-16">
        {/* Step Indicator Timeline (Mulberry Style) */}
        <div className="bg-white border-b border-gray-200 py-4 md:py-6">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="flex items-center justify-center">
              {/* Step 1: Bag (Current) */}
              <div className="flex flex-col items-center flex-1 max-w-[120px]">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-black text-white flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  1
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-900">Bag</span>
              </div>

              {/* Line */}
              <div className="h-0.5 bg-gray-300 flex-1 max-w-[80px] md:max-w-[120px] -mt-6 md:-mt-8"></div>

              {/* Step 2: Delivery (Pending) */}
              <div className="flex flex-col items-center flex-1 max-w-[120px]">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-300 text-gray-600 flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  2
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-500">Delivery</span>
              </div>

              {/* Line */}
              <div className="h-0.5 bg-gray-300 flex-1 max-w-[80px] md:max-w-[120px] -mt-6 md:-mt-8"></div>

              {/* Step 3: Payment (Pending) */}
              <div className="flex flex-col items-center flex-1 max-w-[120px]">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-300 text-gray-600 flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  3
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-500">Payment</span>
              </div>
            </div>
          </div>
        </div>

        {/* Cart Content */}
        <section className="px-4 md:px-8 py-8 md:py-12">
          <div className="max-w-7xl mx-auto">
            {!displayHasItems ? (
              <div className="text-center py-16">
                <div className="flex justify-center mb-6">
                  <ShoppingCart className="w-16 h-16 text-gray-400" />
                </div>
                <h2 className="text-2xl font-semibold mb-4">Your Shopping Bag is Empty</h2>
                <p className="text-gray-600 mb-8">Discover our exquisite collection and find your perfect piece.</p>
                <Link href="/shop/handbags">
                  <button className="bg-black text-white px-8 py-3 font-medium hover:bg-gray-800 transition min-h-[48px]">
                    CONTINUE SHOPPING
                  </button>
                </Link>
              </div>
            ) : isGuest ? (
              /* GUEST CART VIEW - Same as Authenticated */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                <div className="lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className="text-2xl font-semibold">Shopping Cart</h2>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <Lock className="w-3 h-3" />
                        Login to checkout and save your items
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 md:space-y-6">
                    {guestCartItems.map((item, index) => {
                      const product = item.productData;
                      const variant = product?.variants?.find(v => v._id === item.variantId);
                      const displayPrice = variant?.price || product?.price || 0;
                      const itemTotal = displayPrice * item.quantity;
                      const imageUrl = variant?.images?.[0] || product?.images?.[0] || '/images/product1.png';
                      const availableStock = variant?.stockQuantity || product?.stockQuantity || 0;
                      const category = product?.category || 'Evening';

                      return (
                        <div key={`guest-${item.productId}-${item.variantId || index}`} className="flex flex-col sm:flex-row gap-4 pb-6 border-b border-gray-200">
                          <div className="relative w-full sm:w-48 h-48 bg-gray-100 overflow-hidden">
                            <img
                              src={imageUrl}
                              alt={product?.title || 'Product'}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = '/images/product1.png';
                              }}
                            />
                          </div>

                          <div className="flex-1 flex flex-col justify-between">
                            <div>
                              <h3 className="text-lg font-medium mb-2">{product?.title || 'Product'}</h3>
                              <div className="text-gray-600 text-sm mb-2">
                                <span>Category: {category}</span>
                                {variant && (
                                  <span className="ml-3">Color: {variant.colorName}</span>
                                )}
                              </div>
                              <p className="text-lg font-medium">${displayPrice.toLocaleString()}</p>
                              <p className="text-sm text-gray-600 mt-1">
                                Item Total: ${itemTotal.toLocaleString()}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Stock: {availableStock} available
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-4">
                              {/* Quantity controls for guest cart */}
                              <div className="flex items-center border border-gray-300">
                                <button
                                  onClick={() => {
                                    if (item.quantity === 1) {
                                      const { removeGuestCartItem } = useCartStore.getState();
                                      removeGuestCartItem(item.productId, item.variantId);
                                    } else {
                                      const { updateGuestCartItem } = useCartStore.getState();
                                      updateGuestCartItem(item.productId, item.variantId, item.quantity - 1);
                                    }
                                  }}
                                  className={`px-3 py-2 transition ${item.quantity === 1
                                    ? 'hover:bg-red-50 text-red-600'
                                    : 'hover:bg-gray-100 text-gray-700'
                                    }`}
                                  title={item.quantity === 1 ? "Remove from cart" : "Decrease quantity"}
                                >
                                  {item.quantity === 1 ? (
                                    <Trash2 className="w-4 h-4" />
                                  ) : (
                                    <Minus className="w-4 h-4" />
                                  )}
                                </button>

                                <span className="px-4 py-2 border-x border-gray-300 min-w-12 text-center">
                                  {item.quantity}
                                </span>

                                <button
                                  onClick={() => {
                                    const { updateGuestCartItem } = useCartStore.getState();
                                    if (item.quantity < availableStock) {
                                      updateGuestCartItem(item.productId, item.variantId, item.quantity + 1);
                                    } else {
                                      toast({ title: 'Maximum quantity reached for this variant' });
                                    }
                                  }}
                                  disabled={item.quantity >= availableStock}
                                  className="px-3 py-2 hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                  title={item.quantity >= availableStock ? "Maximum stock reached" : "Increase quantity"}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>

                              <button
                                onClick={() => {
                                  const { removeGuestCartItem } = useCartStore.getState();
                                  removeGuestCartItem(item.productId, item.variantId);
                                  toast({ title: 'Item removed from cart' });
                                }}
                                className="flex items-center gap-1 bg-black text-white hover:bg-gray-800 text-sm px-4 py-2"
                              >
                                <Trash2 className="w-4 h-4" />
                                Remove
                              </button>
                            </div>

                            {/* Stock Warning Message */}
                            {item.quantity >= availableStock && (
                              <div className="mt-2 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                                Maximum quantity reached for this variant
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-8">
                    <Link href="/shop/handbags">
                      <button className="flex items-center gap-2 px-6 py-3 transition font-medium cursor-pointer hover:bg-gray-50">
                        <ArrowLeft className="w-4 h-4" />
                        Continue Shopping
                      </button>
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-1">
                  <div className="bg-gray-50 p-6 sticky top-24">
                    <h3 className="text-xl font-semibold mb-6">Order Summary</h3>
                    
                    <div className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal</span>
                        <span>${(() => {
                          const subtotal = guestCartItems.reduce((sum, item) => {
                            const product = item.productData;
                            const variant = product?.variants?.find(v => v._id === item.variantId);
                            const price = variant?.price || product?.price || 0;
                            return sum + (price * item.quantity);
                          }, 0);
                          return subtotal.toLocaleString();
                        })()}</span>
                      </div>
                      
                      {/* Discount Row - Only show if coupon applied */}
                      {guestAppliedCoupon && (() => {
                        const subtotal = guestCartItems.reduce((sum, item) => {
                          const product = item.productData;
                          const variant = product?.variants?.find(v => v._id === item.variantId);
                          const price = variant?.price || product?.price || 0;
                          return sum + (price * item.quantity);
                        }, 0);
                        const discount = guestAppliedCoupon.discountType === 'percentage'
                          ? (subtotal * guestAppliedCoupon.discountValue / 100)
                          : guestAppliedCoupon.discountValue;
                        return (
                          <div className="flex justify-between text-sm text-green-600">
                            <span>Discount ({guestAppliedCoupon.code})</span>
                            <span>-${discount.toFixed(2)}</span>
                          </div>
                        );
                      })()}
                      
                      <div className="flex justify-between text-sm">
                        <span>Shipping</span>
                        <span>FREE</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>Tax (8.5%)</span>
                        <span>${(() => {
                          const subtotal = guestCartItems.reduce((sum, item) => {
                            const product = item.productData;
                            const variant = product?.variants?.find(v => v._id === item.variantId);
                            const price = variant?.price || product?.price || 0;
                            return sum + (price * item.quantity);
                          }, 0);
                          const discount = guestAppliedCoupon 
                            ? (guestAppliedCoupon.discountType === 'percentage'
                              ? (subtotal * guestAppliedCoupon.discountValue / 100)
                              : guestAppliedCoupon.discountValue)
                            : 0;
                          const afterDiscount = subtotal - discount;
                          return (Math.round(afterDiscount * 0.085 * 100) / 100).toFixed(2);
                        })()}</span>
                      </div>

                      <div className="border-t border-gray-200 pt-4">
                        <div className="flex justify-between text-lg font-semibold">
                          <span>Total</span>
                          <span>${(() => {
                            const subtotal = guestCartItems.reduce((sum, item) => {
                              const product = item.productData;
                              const variant = product?.variants?.find(v => v._id === item.variantId);
                              const price = variant?.price || product?.price || 0;
                              return sum + (price * item.quantity);
                            }, 0);
                            const discount = guestAppliedCoupon 
                              ? (guestAppliedCoupon.discountType === 'percentage'
                                ? (subtotal * guestAppliedCoupon.discountValue / 100)
                                : guestAppliedCoupon.discountValue)
                              : 0;
                            const afterDiscount = subtotal - discount;
                            const total = afterDiscount * 1.085;
                            return total.toFixed(2);
                          })()}</span>
                        </div>
                      </div>
                    </div>

                    {/* Promo Code Section - View Only for Guests */}
                    <div className="mt-6">
                      <label htmlFor="guest-promo-code" className="block text-sm font-medium text-gray-900 mb-2">
                        Promo Code
                      </label>
                      <button
                        onClick={() => setShowCoupons(!showCoupons)}
                        className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 mb-3"
                      >
                        <Ticket className="w-3 h-3" />
                        {showCoupons ? 'Hide coupons' : 'View available coupons'}
                        {showCoupons ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      </button>

                      {/* Coupon Input - Enabled for Guests */}
                      <div className="flex flex-col sm:flex-row items-stretch gap-2 mb-3">
                        <input
                          type="text"
                          id="guest-promo-code"
                          placeholder="ENTER CODE"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          className="flex-1 border border-gray-300 px-3 sm:px-4 py-3 text-sm bg-white uppercase placeholder:text-gray-400 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-black"
                        />
                        <button
                          onClick={async () => {
                            if (!promoCode.trim()) {
                              toast({ title: 'Please enter a coupon code' });
                              return;
                            }
                            setApplyingCoupon(true);
                            const result = applyGuestCoupon(promoCode);
                            setApplyingCoupon(false);
                            if (result.success) {
                              setPromoCode('');
                            }
                          }}
                          disabled={applyingCoupon || !promoCode.trim()}
                          className="flex items-center justify-center gap-1.5 bg-black text-white px-4 sm:px-6 py-3 text-sm font-medium hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed whitespace-nowrap min-h-[44px] w-full sm:w-auto transition"
                        >
                          {applyingCoupon ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              Applying...
                            </>
                          ) : (
                            <>
                              <Tag className="w-4 h-4" />
                              Apply
                            </>
                          )}
                        </button>
                      </div>

                      {/* Applied Coupon Display */}
                      {guestAppliedCoupon && (
                        <div className="mb-3 bg-green-50 border border-green-200 rounded-lg p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Check className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-medium text-green-800">
                                {guestAppliedCoupon.code} applied
                              </span>
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                                {guestAppliedCoupon.discountType === 'percentage'
                                  ? `-${guestAppliedCoupon.discountValue}%`
                                  : `-$${guestAppliedCoupon.discountValue}`}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                removeGuestCoupon();
                                setPromoCode('');
                              }}
                              className="text-green-700 hover:text-green-900"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Available Coupons List - Viewable by Guests */}
                      {showCoupons && (
                        <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden">
                          <div className="bg-gray-100 px-3 py-2 border-b border-gray-200">
                            <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                              <Gift className="w-4 h-4" />
                              Available Coupons
                            </span>
                          </div>

                          <div className="max-h-64 overflow-y-auto p-3 space-y-2">
                            {loadingCoupons ? (
                              <div className="flex justify-center items-center py-8">
                                <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
                              </div>
                            ) : availableCoupons.length === 0 ? (
                              <div className="text-center py-6">
                                <p className="text-sm text-gray-500">No coupons available for your cart</p>
                              </div>
                            ) : (
                              availableCoupons.map((coupon) => (
                                <div
                                  key={coupon._id}
                                  className={`bg-white border rounded p-3 ${
                                    coupon.isEligible
                                      ? 'border-green-200 bg-green-50'
                                      : 'border-gray-200 opacity-60'
                                  }`}
                                >
                                  <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="font-mono font-bold text-sm bg-white px-2 py-1 rounded border border-gray-300">
                                          {coupon.code}
                                        </span>
                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                                          {coupon.discountType === 'percentage'
                                            ? `${coupon.discountValue}% OFF`
                                            : `$${coupon.discountValue} OFF`}
                                        </span>
                                        {coupon.isEligible && (
                                          <Check className="w-4 h-4 text-green-600" />
                                        )}
                                      </div>
                                      <p className="text-xs text-gray-700 mb-1">
                                        {coupon.description}
                                      </p>
                                      {coupon.minOrderValue > 0 && (
                                        <p className="text-xs text-gray-500">
                                          Min. order: ${coupon.minOrderValue}
                                        </p>
                                      )}
                                      {!coupon.isEligible && coupon.minOrderValue > 0 && (
                                        <p className="text-xs text-orange-600 mt-1">
                                          Add ${(coupon.minOrderValue - (guestCart.reduce((sum, item) => {
                                            const product = item.productData;
                                            const variant = product?.variants?.find(v => v._id === item.variantId);
                                            const price = variant?.price || product?.price || 0;
                                            return sum + (price * item.quantity);
                                          }, 0))).toFixed(2)} more to unlock
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-6">
                      <button
                        onClick={handleCheckout}
                        disabled={isCheckingOut}
                        className="w-full bg-black text-white py-4 font-medium hover:bg-gray-800 transition flex items-center justify-center gap-2 min-h-[52px]"
                      >
                        {isCheckingOut ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4" />
                            Proceed to Checkout
                          </>
                        )}
                      </button>
                      
                      <div className="flex items-center justify-center gap-1 text-xs text-gray-500 mt-3">
                        <Lock className="w-3 h-3" />
                        Secure checkout • SSL encrypted
                      </div>

                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <div className="flex items-start gap-2 text-xs text-gray-600">
                          <Truck className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>Free shipping on orders over $1,000</span>
                        </div>
                        <div className="flex items-start gap-2 text-xs text-gray-600 mt-2">
                          <Shield className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>100% secure payments</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* AUTHENTICATED CART VIEW - Original */
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                <div className="lg:col-span-2">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h2 className="text-2xl font-semibold">Shopping Cart</h2>
                      {syncing && (
                        <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Syncing with server...
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handleClearCart}
                        className="flex items-center gap-2 bg-black text-white hover:bg-gray-800 text-sm font-medium px-4 py-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        Clear Cart
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4 md:space-y-6">
                    {cartItems.map((item) => {
                      const isUpdating = updatingItems.has(item._id);
                      const isRemoving = removingItems.has(item._id);
                      const displayPrice = getDisplayPrice(item);
                      const itemTotal = displayPrice * item.quantity;
                      const availableStock = getAvailableStock(item);
                      const itemIssue = validationIssues?.find(issue =>
                        issue.productName === item.productId?.title &&
                        (!item.variant || issue.color === item.variant?.colorName)
                      );

                      return (
                        <div key={item._id} className={`flex flex-col sm:flex-row gap-4 pb-6 border-b ${itemIssue ? 'border-red-300 bg-red-50 p-4 rounded-lg' : 'border-gray-200'}`}>
                          <div className="relative w-full sm:w-48 h-48 bg-gray-100 overflow-hidden">
                            <Image
                              src={getCartItemImage(item)}
                              alt={item.productId.title}
                              fill
                              className="object-cover"
                              unoptimized
                              onError={(e) => {
                                e.target.src = '/images/product1.png';
                              }}
                            />

                            {/* Loading Overlay */}
                            {(isUpdating || isRemoving) && (
                              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              </div>
                            )}
                          </div>

                          <div className="flex-1 flex flex-col justify-between">
                            <div>
                              <h3 className="text-lg font-medium mb-2">{item.productId.title}</h3>
                              <div className="text-gray-600 text-sm mb-2">
                                <span>Category: {item.productId.category}</span>
                                {item.variant && (
                                  <span className="ml-3">Color: {item.variant.colorName}</span>
                                )}
                              </div>
                              <p className="text-lg font-medium">{formatPrice(displayPrice)}</p>
                              <p className="text-sm text-gray-600 mt-1">
                                Item Total: {formatPrice(itemTotal)}
                              </p>
                              <p className="text-xs text-gray-500 mt-1">
                                Stock: {availableStock} available
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-4">
                              {/* Quantity controls with loading states */}
                              <div className="flex items-center border border-gray-300">
                                {/* LEFT BUTTON: Delete when quantity is 1, Minus when quantity > 1 */}
                                <button
                                  onClick={() => item.quantity === 1 ? handleRemoveItem(item._id) : handleDecreaseQuantity(item._id, item.quantity)}
                                  disabled={isUpdating || isRemoving}
                                  className={`px-3 py-2 transition ${item.quantity === 1
                                    ? 'hover:bg-red-50 text-red-600'
                                    : 'hover:bg-gray-100 text-gray-700'
                                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                                  title={item.quantity === 1 ? "Remove from cart" : "Decrease quantity"}
                                >
                                  {item.quantity === 1 ? (
                                    <Trash2 className="w-4 h-4" />
                                  ) : (
                                    <Minus className="w-4 h-4" />
                                  )}
                                </button>

                                <span className="px-4 py-2 border-x border-gray-300 min-w-12 text-center">
                                  {isUpdating || isRemoving ? (
                                    <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                                  ) : (
                                    item.quantity
                                  )}
                                </span>

                                <button
                                  onClick={() => handleIncreaseQuantity(item._id, item.quantity)}
                                  disabled={isUpdating || isRemoving || item.quantity >= availableStock}
                                  className="px-3 py-2 hover:bg-gray-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                                  title={item.quantity >= availableStock ? "Maximum stock reached" : "Increase quantity"}
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>

                              <button
                                onClick={() => handleRemoveItem(item._id)}
                                disabled={isUpdating || isRemoving}
                                className="flex items-center gap-1 bg-black text-white hover:bg-gray-800 text-sm px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <Trash2 className="w-4 h-4" />
                                Remove
                              </button>
                            </div>

                            {/* Stock Warning Message */}
                            {item.quantity >= availableStock && !itemIssue && (
                              <div className="mt-2 text-xs text-orange-600 bg-orange-50 px-2 py-1 rounded">
                                Maximum quantity reached for this variant
                              </div>
                            )}

                            {/* Validation Issue Message */}
                            {itemIssue && (
                              <div className="mt-2 text-xs text-red-600 bg-red-100 px-2 py-1 rounded flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3" />
                                {itemIssue.type === 'insufficient_stock'
                                  ? `Only ${itemIssue.available} available (you have ${item.quantity})`
                                  : itemIssue.message
                                }
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-8">
                    <Link href="/shop/handbags">
                      <button className="flex items-center gap-2 px-6 py-3 transition font-medium cursor-pointer hover:bg-gray-50">
                        <ArrowLeft className="w-4 h-4" />
                        Continue Shopping
                      </button>
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-1">
                  <div className="bg-gray-50 p-6 sticky top-24">
                    <h3 className="text-xl font-semibold mb-6">Order Summary</h3>

                    <div className="space-y-4">
                      <div className="flex justify-between text-sm">
                        <span>Subtotal</span>
                        <span>{formatPrice(cart.subtotal)}</span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span>Shipping</span>
                        <span>{cart.shippingCost === 0 ? 'FREE' : formatPrice(cart.shippingCost)}</span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span>Tax (8.5%)</span>
                        <span>{formatPrice(cart.tax)}</span>
                      </div>

                      {cart.appliedCoupon && (
                        <>
                          <div className="flex justify-between text-sm text-gray-500">
                            <span>Total (Pre-discount)</span>
                            <span className="line-through">{formatPrice(cart.subtotal + cart.tax + (cart.shippingCost || 0))}</span>
                          </div>
                          <div className="flex justify-between text-sm text-green-600">
                            <span className="flex items-center gap-1">
                              <Tag className="w-4 h-4" />
                              Discount ({cart.appliedCoupon.code})
                            </span>
                            <span>-{formatPrice(cart.discountAmount)}</span>
                          </div>
                        </>
                      )}

                      <div className="border-t border-gray-200 pt-4">
                        <div className="flex justify-between text-lg font-semibold">
                          <span>Total</span>
                          <span>{formatPrice(cart.total)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Coupon Section */}
                    <div className="mt-6">
                      <label htmlFor="promo-code" className="block text-sm font-medium text-gray-900 mb-2">
                        Promo Code
                      </label>
                      {!cart.appliedCoupon && (
                        <button
                          onClick={handleToggleCoupons}
                          className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 mb-3"
                        >
                          <Ticket className="w-3 h-3" />
                          {showCoupons ? 'Hide coupons' : 'View available coupons'}
                          {showCoupons ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      )}

                      {/* Manual Coupon Input */}
                      <div className="flex flex-col sm:flex-row items-stretch gap-2 mb-3">
                        <input
                          type="text"
                          id="promo-code"
                          placeholder="ENTER CODE"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          className="flex-1 border border-gray-300 px-3 sm:px-4 py-3 text-sm focus:outline-none focus:border-gray-900 uppercase placeholder:text-gray-400 min-h-[44px]"
                          disabled={applyingCoupon || !!cart.appliedCoupon}
                        />
                        {cart.appliedCoupon ? (
                          <button
                            onClick={handleRemoveCoupon}
                            disabled={applyingCoupon}
                            className="flex items-center justify-center gap-1.5 bg-red-600 text-white px-4 sm:px-6 py-3 text-sm font-medium hover:bg-red-700 transition cursor-pointer disabled:bg-gray-400 whitespace-nowrap min-h-[44px] w-full sm:w-auto"
                          >
                            <X className="w-4 h-4" />
                            Remove
                          </button>
                        ) : (
                          <button
                            onClick={handleApplyCoupon}
                            disabled={applyingCoupon || !promoCode.trim()}
                            className="flex items-center justify-center gap-1.5 bg-gray-800 text-white px-4 sm:px-6 py-3 text-sm font-medium hover:bg-gray-700 transition cursor-pointer disabled:bg-gray-400 whitespace-nowrap min-h-[44px] w-full sm:w-auto"
                          >
                            <Tag className="w-4 h-4" />
                            {applyingCoupon ? "Applying..." : "Apply"}
                          </button>
                        )}
                      </div>

                      {/* Applied Coupon Display */}
                      {cart.appliedCoupon && (
                        <div className="bg-green-50 border border-green-200 rounded p-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <Check className="w-4 h-4 text-green-600" />
                              </div>
                              <div>
                                <p className="font-semibold text-green-800 text-sm">{cart.appliedCoupon.code}</p>
                                <p className="text-xs text-green-600">
                                  {cart.appliedCoupon.discountType === 'percentage'
                                    ? `${cart.appliedCoupon.discountValue}% off`
                                    : `$${cart.appliedCoupon.discountValue} off`}
                                </p>
                              </div>
                            </div>
                            <span className="text-green-700 font-semibold text-base">-{formatPrice(cart.discountAmount)}</span>
                          </div>
                        </div>
                      )}

                      {/* Available Coupons List */}
                      {showCoupons && !cart.appliedCoupon && (
                        <div className="mt-3 border border-gray-200 rounded-lg overflow-hidden">
                          <div className="bg-gray-100 px-3 py-2 border-b border-gray-200">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                                <Gift className="w-4 h-4" />
                                Available Coupons
                              </span>
                              {loadingCoupons && (
                                <RefreshCw className="w-4 h-4 animate-spin text-gray-500" />
                              )}
                            </div>
                          </div>

                          <div className="max-h-64 overflow-y-auto">
                            {loadingCoupons ? (
                              <Loader text="Loading coupons..." className="p-4" />
                            ) : availableCoupons.length === 0 ? (
                              <div className="p-4 text-center text-gray-500">
                                <Ticket className="w-8 h-8 mx-auto mb-2 opacity-50" />
                                <p className="text-sm">No coupons available at the moment</p>
                              </div>
                            ) : (
                              <div className="divide-y divide-gray-100">
                                {availableCoupons.map((coupon) => (
                                  <div
                                    key={coupon._id}
                                    className={`p-3 ${coupon.isEligible ? 'bg-white hover:bg-gray-50' : 'bg-gray-50 opacity-75'}`}
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-1">
                                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded ${coupon.isEligible
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-gray-200 text-gray-600'
                                            }`}>
                                            {coupon.discountType === 'percentage' ? (
                                              <><Percent className="w-3 h-3" />{coupon.discountValue}% OFF</>
                                            ) : (
                                              <>${coupon.discountValue} OFF</>
                                            )}
                                          </span>
                                          <code className="text-xs font-mono bg-gray-100 px-1.5 py-0.5 rounded">
                                            {coupon.code}
                                          </code>
                                        </div>
                                        <p className="text-xs text-gray-600 mb-1">{coupon.description}</p>
                                        <div className="flex items-center gap-2 text-xs">
                                          {coupon.isEligible ? (
                                            <span className="text-green-600 flex items-center gap-1">
                                              <Check className="w-3 h-3" />
                                              Save {formatPrice(coupon.potentialDiscount)}
                                            </span>
                                          ) : (
                                            <span className="text-orange-600 flex items-center gap-1">
                                              <Lock className="w-3 h-3" />
                                              {coupon.reason}
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                      <button
                                        onClick={() => handleApplyCouponFromList(coupon.code)}
                                        disabled={!coupon.isEligible || applyingCouponId === coupon.code}
                                        className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded transition ${coupon.isEligible
                                          ? 'bg-black text-white hover:bg-gray-800 cursor-pointer'
                                          : 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                          } disabled:opacity-50`}
                                      >
                                        {applyingCouponId === coupon.code ? (
                                          <RefreshCw className="w-3 h-3 animate-spin" />
                                        ) : (
                                          'Apply'
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Eligible count footer */}
                          {!loadingCoupons && availableCoupons.length > 0 && (
                            <div className="bg-gray-50 px-3 py-2 border-t border-gray-200 text-xs text-gray-500">
                              {availableCoupons.filter(c => c.isEligible).length} of {availableCoupons.length} coupons eligible for your cart
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={handleCheckout}
                      className="w-full bg-black text-white py-4 font-medium hover:bg-gray-800 transition mt-6 cursor-pointer disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      disabled={syncing || updatingItems.size > 0 || removingItems.size > 0 || isCheckingOut || isValidating}
                    >
                      {isCheckingOut || isValidating ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          {isValidating ? 'Validating Cart...' : 'Processing...'}
                        </>
                      ) : syncing || updatingItems.size > 0 || removingItems.size > 0 ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Updating...
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-5 h-5" />
                          Proceed to Checkout
                        </>
                      )}
                    </button>

                    {/* Validation Issues Warning */}
                    {validationIssues?.length > 0 && (
                      <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2 text-red-700 font-medium mb-2">
                          <AlertTriangle className="w-4 h-4" />
                          Cart Issues Detected
                        </div>
                        <ul className="text-sm text-red-600 space-y-1">
                          {validationIssues.map((issue, index) => (
                            <li key={index} className="flex items-start gap-1">
                              <span className="mt-1">•</span>
                              <span>{issue.message}</span>
                            </li>
                          ))}
                        </ul>
                        <button
                          onClick={() => validateCart()}
                          disabled={isValidating}
                          className="mt-2 text-sm text-red-700 hover:text-red-800 underline flex items-center gap-1"
                        >
                          <RefreshCw className={`w-3 h-3 ${isValidating ? 'animate-spin' : ''}`} />
                          Revalidate Cart
                        </button>
                      </div>
                    )}

                    {/* Warnings from hybrid SKU system */}
                    {warnings?.length > 0 && (
                      <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <div className="flex items-center gap-2 text-yellow-700 font-medium mb-2">
                          <AlertTriangle className="w-4 h-4" />
                          Notice
                        </div>
                        <ul className="text-sm text-yellow-600 space-y-1">
                          {warnings.map((warning, index) => (
                            <li key={index}>• {warning}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 text-center">
                      <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                        <Shield className="w-4 h-4" />
                        Secure checkout • SSL encrypted
                      </p>
                    </div>

                    <div className="mt-6 space-y-3 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-green-600" />
                        <span>Free shipping on orders over $1,000</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-blue-600" />
                        <span>30-day return policy</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-amber-600" />
                        <span>Authenticity guaranteed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <Footer />
      </div>
    </div>
  );
}