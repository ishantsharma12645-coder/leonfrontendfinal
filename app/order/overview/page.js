"use client";

import { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from '@/hooks/use-toast';
import useCartStore from '@/lib/store/cartStore';
import useAuthStore from '@/lib/store/authStore';
import Header from '@/app/components/Header';
import Loader from '@/app/components/Loader';
import OrderDetailsSection from '@/app/components/checkout/OrderDetailsSection';
import DeliveryAddressCard from '@/app/components/checkout/DeliveryAddressCard';
import OrderSummaryCard from '@/app/components/checkout/OrderSummaryCard';
import PaymentNote from '@/app/components/checkout/PaymentNote';
import Footer from '@/app/components/Footer';
import AddressModal from '@/app/components/checkout/AddressModal';

const OrderOverview = () => {
  const router = useRouter();
  const { cart, fetchCart, updateCartItem, removeCartItem } = useCartStore();
  const { user, isAuthenticated, getUserProfile } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressFormData, setAddressFormData] = useState({
    street: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
    phone: '',
    countryCode: '+1'
  });
  const [isUpdatingAddress, setIsUpdatingAddress] = useState(false);

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  // Get delivery address from user profile
  const deliveryAddress = user?.address ? {
    name: user.name || 'User',
    street: user.address.street || '',
    city: user.address.city || '',
    state: user.address.state || '',
    zipCode: user.address.zipCode || '',
    country: user.address.country || '',
    phone: user.phone || ''
  } : null;

  useEffect(() => {
    // Check authentication
    if (!isAuthenticated()) {
      toast({ title: 'Please login to view order overview' });
      
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('redirectAfterLogin', '/order/overview');
      }
      router.push('/auth');
      return;
    }

    // Fetch cart and user profile on mount
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchCart(),
        getUserProfile()
      ]);
      setLoading(false);
    };

    loadData();
  }, [isAuthenticated, router, fetchCart, getUserProfile]);

  useEffect(() => {
    // Transform cart data to match component structure (use same logic as cart page)
    if (cart?.items) {
      const transformedItems = cart.items.map(item => {
        const product = item.productId || item.product || {};
        const variant = item.variant || null;

        // Construct proper image URL (prefer variant images)
        let imageUrl = '/images/placeholder.jpg';
        const firstImage = variant?.images?.[0] || product?.images?.[0];
        if (firstImage) imageUrl = firstImage.startsWith('http') ? firstImage : `${BACKEND_URL}${firstImage}`;

        // Price per unit (variant price > priceAtAdd > product price)
        const pricePerUnit = Number(variant?.price ?? item.priceAtAdd ?? item.price ?? product?.price ?? 0) || 0;

        // Total price
        const qty = Number(item.quantity ?? 1) || 1;
        const totalPrice = Number(item.itemTotal ?? item.totalPrice ?? (pricePerUnit * qty) ?? 0) || 0;

        return {
          id: item._id || item.id,
          name: product?.title || product?.name || 'Unknown Product',
          price: totalPrice,
          pricePerUnit: pricePerUnit,
          image: imageUrl,
          size: variant?.size || item.size || 'One Size',
          color: {
            name: variant?.colorName || variant?.color || item.color || 'Default',
            hex: variant?.hexCode || variant?.colorHex || item.colorHex || '#000000'
          },
          quantity: qty
        };
      });
      setItems(transformedItems);
    }
  }, [cart, BACKEND_URL]);

  const handleQuantityChange = async (id, quantity) => {
    if (quantity < 1) return;

    try {
      // Optimistically update UI
      setItems(prev =>
        prev.map(item =>
          item.id === id ? { ...item, quantity } : item
        )
      );

      // Update in backend (store expects a numeric quantity)
      await updateCartItem(id, quantity);
      toast({ title: 'Quantity updated' });
    } catch (error) {
      toast({ title: 'Failed to update quantity' });
      // Revert on error
      await fetchCart();
    }
  };

  const handleRemoveItem = async (id) => {
    try {
      await removeCartItem(id);
      toast({ title: 'Item removed from order' });
    } catch (error) {
      toast({ title: 'Failed to remove item' });
    }
  };

  const handleEditAddress = () => {
    // Parse phone number to separate country code and phone
    const parsePhoneNumber = (fullPhone) => {
      if (!fullPhone) return { countryCode: '+1', phone: '' };
      
      const countryCodes = ['+971', '+966', '+91', '+86', '+81', '+49', '+44', '+39', '+34', '+33', '+61', '+55', '+82', '+7', '+1'];
      
      for (const code of countryCodes) {
        if (fullPhone.startsWith(code)) {
          return {
            countryCode: code,
            phone: fullPhone.substring(code.length)
          };
        }
      }
      
      return { countryCode: '+1', phone: fullPhone };
    };

    // Initialize form with existing address
    if (user?.address) {
      const { countryCode, phone } = parsePhoneNumber(user.phone);
      // Clean up invalid state values (e.g., '-Select-')
      const validState = user.address.state && user.address.state !== '-Select-' ? user.address.state : '';
      setAddressFormData({
        street: user.address.street || '',
        city: user.address.city || '',
        state: validState,
        country: user.address.country || '',
        zipCode: user.address.zipCode || '',
        phone: phone,
        countryCode: countryCode
      });
    }
    setIsAddressModalOpen(true);
  };

  const handleAddressInputChange = (e) => {
    const { name, value } = e.target;
    setAddressFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleUpdateAddress = async (e) => {
    e.preventDefault();

    if (!addressFormData.street.trim() || !addressFormData.city.trim() || !addressFormData.phone?.trim()) {
      toast({ title: 'Street, city, and phone number are required' });
      return;
    }

    // Validate state field - should not be empty or default placeholder value
    if (!addressFormData.state?.trim() || addressFormData.state.trim() === '-Select-') {
      toast({ title: 'Please enter a valid state/province' });
      return;
    }

    try {
      setIsUpdatingAddress(true);

      const token = localStorage.getItem('auth_token');

      // Combine country code with phone number
      const fullPhoneNumber = `${addressFormData.countryCode}${addressFormData.phone.trim()}`;

      // Match profile page structure - send name, phone, and address together
      const updateData = {
        name: user.name, // Keep existing name
        phone: fullPhoneNumber, // Combined phone with country code
        address: {
          street: addressFormData.street,
          city: addressFormData.city,
          state: addressFormData.state,
          country: addressFormData.country,
          zipCode: addressFormData.zipCode
        }
      };

      console.log('Sending address update data:', updateData);

      const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();
      console.log('Address update response:', data);

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired
          toast({ title: 'Session expired. Please login again.' });
          setIsAddressModalOpen(false);
          router.push('/auth');
          return;
        }
        throw new Error(data.message || 'Failed to update address');
      }

      if (data.success) {
        toast({ title: 'Address updated successfully!' });
        await getUserProfile(); // Refresh user data
        setIsAddressModalOpen(false);
      } else {
        throw new Error(data.message || 'Failed to update address');
      }
    } catch (error) {
      console.error('Update address error:', error);
      toast({ title: error.message || 'Failed to update address' });
    } finally {
      setIsUpdatingAddress(false);
    }
  };

  const handleContinueToPayment = async () => {
    if (!items.length) {
      toast({ title: 'Your cart is empty' });
      return;
    }

    const isAddressComplete = deliveryAddress &&
      deliveryAddress.street?.trim() &&
      deliveryAddress.city?.trim() &&
      deliveryAddress.state?.trim() &&
      deliveryAddress.country?.trim() &&
      deliveryAddress.phone?.trim();

    if (!isAddressComplete) {
      toast({ title: 'Please complete your delivery address and phone number' });
      
      if (deliveryAddress) {
        setAddressFormData(prev => ({
          ...prev,
          street: deliveryAddress.street || '',
          city: deliveryAddress.city || '',
          state: deliveryAddress.state || '',
          country: deliveryAddress.country || '',
          zipCode: deliveryAddress.zipCode || '',
          phone: deliveryAddress.phone || ''
        }));
      }
      setIsAddressModalOpen(true);
      return;
    }

    try {
      setLoading(true);
      toast({ title: 'Initiating payment...' });

      console.log('📦 Delivery Address:', deliveryAddress);
      console.log('📦 Cart Summary:', { 
        items: cart?.items?.length, 
        total: cart?.total,
        subtotal: cart?.subtotal 
      });

      const { paymentService } = await import('@/lib/service/payment');
      const { url } = await paymentService.createCheckout({
        shippingAddress: deliveryAddress,
        billingAddress: deliveryAddress,
        useSameAddressForBilling: true
      });
      console.log('Checkout URL:', url);

      if (url) {
        window.location.href = url;
      } else {
        toast({ title: 'Failed to initiate payment' });
        setLoading(false);
      }
    } catch (error) {
      console.error('Payment error:', error);
      toast({ title: error.message || 'Failed to initiate payment' });

      // Refresh cart to reflect any stock changes (e.g. if item went out of stock)
      await fetchCart();

      setLoading(false);
    }
  };

  // Calculate order summary from cart
  const orderSummary = {
    subtotal: cart?.subtotal || 0,
    shipping: cart?.shippingCost || 0,
    tax: cart?.tax || 0,
    discount: cart?.appliedCoupon ? {
      code: cart.appliedCoupon.code,
      amount: cart.discountAmount || cart.appliedCoupon.discountAmount || 0
    } : null,
    preDiscountTotal: (cart?.subtotal || 0) + (cart?.tax || 0) + (cart?.shippingCost || 0),
    total: cart?.total || 0
  };

  const expectedDelivery = 'December 18 - 20, 2024';

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-gray-900 font-sans">
        <Header hideCategories={true} />
        <div className="pt-16">
          <Loader text="Loading your order..." />
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <Header hideCategories={true} />

      <div className="pt-16">
        {/* Step Indicator Timeline (Mulberry Style) */}
        <div className="bg-white border-b border-gray-200 py-4 md:py-6">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="flex items-center justify-center">
              {/* Step 1: Bag (Completed - Clickable) */}
              <button 
                onClick={() => router.push('/cart')}
                className="flex flex-col items-center flex-1 max-w-[120px] cursor-pointer hover:opacity-80 transition"
              >
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-black text-white flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  ✓
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-900">Bag</span>
              </button>

              {/* Line */}
              <div className="h-0.5 bg-black flex-1 max-w-[80px] md:max-w-[120px] -mt-6 md:-mt-8"></div>

              {/* Step 2: Delivery (Current - Not clickable) */}
              <div className="flex flex-col items-center flex-1 max-w-[120px]">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-black text-white flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  2
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-900">Delivery</span>
              </div>

              {/* Line */}
              <div className="h-0.5 bg-gray-300 flex-1 max-w-[80px] md:max-w-[120px] -mt-6 md:-mt-8"></div>

              {/* Step 3: Payment (Pending - Not clickable) */}
              <div className="flex flex-col items-center flex-1 max-w-[120px]">
                <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-gray-300 text-gray-600 flex items-center justify-center text-sm md:text-base font-medium mb-2">
                  3
                </div>
                <span className="text-xs md:text-sm font-medium text-gray-500">Payment</span>
              </div>
            </div>
          </div>
        </div>

        <main className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-8">
          {items.length === 0 ? (
            <div className="text-center py-12 md:py-16">
              <p className="text-lg md:text-xl text-gray-600 mb-4">Your cart is empty</p>
              <button
                onClick={() => router.push('/shop')}
                className="px-6 py-3 bg-black text-white font-medium hover:bg-gray-800 transition-colors text-sm md:text-base"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6 lg:gap-8">
              {/* Left Column - Order Details */}
              <div className="lg:col-span-3">
                <OrderDetailsSection
                  items={items}
                  expectedDelivery={expectedDelivery}
                  onQuantityChange={handleQuantityChange}
                  onRemove={handleRemoveItem}
                />
              </div>

              {/* Right Column - Summary */}
              <div className="lg:col-span-2 space-y-6">
                {deliveryAddress ? (
                  <DeliveryAddressCard
                    address={deliveryAddress}
                    onEdit={handleEditAddress}
                  />
                ) : (
                  <div className="bg-white border border-gray-200 shadow-sm p-6">
                    <div className="text-center py-4">
                      <p className="text-gray-600 mb-4">No delivery address added</p>
                      <button
                        onClick={handleEditAddress}
                        className="px-6 py-2 bg-[#b9965d] text-white font-medium hover:bg-[#a08650] transition-colors"
                      >
                        Add Address
                      </button>
                    </div>
                  </div>
                )}

                <OrderSummaryCard summary={orderSummary} />

                <PaymentNote />

                <button
                  className="w-full h-14 text-base font-medium bg-[#171717] text-white hover:bg-[#2a2a2a] transition-colors flex items-center justify-center gap-2"
                  onClick={handleContinueToPayment}
                >
                  Continue to Payment
                  <ArrowRight className="w-5 h-5" />
                </button>

                <p className="text-center text-xs text-gray-500">
                  By continuing, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </div>
          )}
        </main>

        {/* Footer */}
        <Footer />

        {/* Address Modal */}
        <AddressModal
          isOpen={isAddressModalOpen}
          onClose={() => setIsAddressModalOpen(false)}
          addressData={addressFormData}
          onChange={handleAddressInputChange}
          onSubmit={handleUpdateAddress}
          isUpdating={isUpdatingAddress}
        />
      </div>
    </div>


  );
};

export default OrderOverview;
