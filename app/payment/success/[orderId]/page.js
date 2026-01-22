"use client";

import { useState, useEffect } from 'react';
import { CheckCircle, Package, MapPin, Calendar, ShoppingBag, Loader2 } from 'lucide-react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import Header from '../../../components/Header';
import Footer from '../../../components/Footer';
import Loader from '../../../components/Loader';
import useCartStore from '../../../../lib/store/cartStore';
import useAuthStore from '../../../../lib/store/authStore';
import { toast } from '@/hooks/use-toast';

const PaymentSuccess = () => {
  const router = useRouter();
  const params = useParams();
  const { fetchCart } = useCartStore();
  const { user } = useAuthStore();
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(true);

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const orderId = params?.orderId;

  useEffect(() => {
    const fetchOrderDetails = async () => {
      if (!orderId) return;

      try {
        const token = localStorage.getItem('auth_token');
        if (!token) {
          toast({ title: 'Please login to view order details' });
          router.push('/auth');
          return;
        }

        const response = await fetch(`${BACKEND_URL}/api/orders/${orderId}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch order details');
        }

        setOrderData(data.data);

        // Refresh cart state (backend clears it on success, so this syncs UI)
        fetchCart();
      } catch (error) {
        console.error('Error fetching order:', error);
        toast({ title: 'Failed to load order details' });
      } finally {
        setLoading(false);
      }
    };

    fetchOrderDetails();
  }, [orderId, BACKEND_URL, router, fetchCart]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-gray-900 font-sans">
        <Header />
        <div className="pt-16">
          <Loader text="Loading order details..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-semibold text-gray-900 mb-4">Order Not Found</h1>
        <button
          onClick={() => router.push('/')}
          className="px-6 py-2 bg-[#171717] text-white rounded hover:bg-[#2a2a2a]"
        >
          Return Home
        </button>
      </div>
    );
  }

  // Calculate estimated delivery (3-5 days from created date)
  const createdDate = new Date(orderData.createdAt);
  const deliveryStart = new Date(createdDate);
  deliveryStart.setDate(createdDate.getDate() + 3);
  const deliveryEnd = new Date(createdDate);
  deliveryEnd.setDate(createdDate.getDate() + 5);

  const estimatedDelivery = `${deliveryStart.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} - ${deliveryEnd.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;

  return (
    <div className="min-h-screen bg-white">
      <Header hideCategories={true} />
      <div className="pt-16">
        <div className="max-w-2xl mx-auto py-12 px-4">
          {/* Success Header */}
          <div className="text-center mb-16">
            <div className="relative inline-flex items-center justify-center mb-8">
              {/* Pulsing/Ripple Animation Rings */}
              <div className="absolute w-32 h-32 bg-emerald-500/20 rounded-full animate-ping" />
              <div className="absolute w-28 h-28 bg-emerald-500/30 rounded-full animate-pulse" />
              {/* Static Background Layers */}
              <div className="absolute w-24 h-24 bg-emerald-100 rounded-full" />
              <div className="relative w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center z-10">
                <CheckCircle className="w-12 h-12 text-emerald-500" strokeWidth={2} />
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl text-[#171717] font-semibold mb-4">
              Your Order Has Been Placed
            </h1>
            <p className="text-gray-600 text-lg leading-relaxed">
              Thank you for shopping with us. We'll send you a confirmation email shortly.
            </p>
          </div>

          {/* Order ID Card */}
          <div className="bg-white border border-gray-200 shadow-sm p-6 mb-6 text-center">
            <p className="text-sm text-gray-600 mb-1">Order ID</p>
            <p className="text-xl text-[#171717] font-semibold tracking-wide">{orderData.orderNumber}</p>
          </div>

          {/* Order Summary Card */}
          <div className="bg-white border border-gray-200 shadow-sm p-6 mb-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-[#b9965d]/10 flex items-center justify-center">
                <Package className="w-5 h-5 text-[#b9965d]" />
              </div>
              <h2 className="text-lg text-[#171717] font-semibold">Order Summary</h2>
            </div>

            <div className="space-y-4 mb-6">
              {orderData.items?.map((item) => {
                let imageUrl = '/images/placeholder.jpg';
                // Check product snapshot images
                if (item.productSnapshot?.images?.length > 0) {
                  const img = item.productSnapshot.images[0].url;
                  if (img) {
                    imageUrl = img.startsWith('http') ? img : `${BACKEND_URL}${img}`;
                  }
                }

                return (
                  <div key={item._id || item.productId} className="flex items-center gap-4">
                    <div className="relative w-14 h-14 bg-gray-100 overflow-hidden">
                      <Image
                        src={imageUrl}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#171717] truncate">{item.name}</p>
                      <p className="text-xs text-gray-600">
                        {item.specifications?.size || 'One Size'} · {item.color || 'Default'} · Qty: {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-[#171717]">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-gray-200 pt-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Subtotal</span>
                <span className="text-[#171717]">${(orderData.totals?.subtotal || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Shipping</span>
                <span className="text-[#171717]">${(orderData.totals?.shipping || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Tax (8.5%)</span>
                <span className="text-[#171717]">${(orderData.totals?.tax || 0).toFixed(2)}</span>
              </div>
              {orderData.totals?.discount > 0 && (
                <>
                  <div className="flex justify-between text-sm mb-2 text-gray-500">
                    <span>Total (Pre-discount)</span>
                    <span className="line-through">${((orderData.totals?.subtotal || 0) + (orderData.totals?.tax || 0) + (orderData.totals?.shipping || 0)).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-green-600">Discount</span>
                    <span className="text-green-600">-${(orderData.totals?.discount || 0).toFixed(2)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-base font-semibold mt-4 pt-4 border-t border-gray-100">
                <span className="text-[#171717]">Total Paid</span>
                <span className="text-[#171717]">${(orderData.totals?.total || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Delivery Address Card */}
          {orderData.shippingAddress && (
            <div className="bg-white border border-gray-200 shadow-sm p-6 mb-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-[#b9965d]/10 flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-[#b9965d]" />
                </div>
                <h2 className="text-lg text-[#171717] font-semibold">Delivery Address</h2>
              </div>

              <div className="space-y-1 text-[#171717]">
                <p className="font-medium">{orderData.shippingAddress.firstName} {orderData.shippingAddress.lastName}</p>
                <p className="text-gray-600 text-sm">{orderData.shippingAddress.street}</p>
                <p className="text-gray-600 text-sm">
                  {orderData.shippingAddress.city}, {orderData.shippingAddress.state} {orderData.shippingAddress.zipCode}
                </p>
                <p className="text-gray-600 text-sm">{orderData.shippingAddress.country}</p>
              </div>
            </div>
          )}

          {/* Estimated Delivery Card */}
          <div className="bg-white border border-gray-200 shadow-sm p-6 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#b9965d]/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#b9965d]" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Estimated Delivery</p>
                <p className="text-lg text-[#171717] font-semibold">{estimatedDelivery}</p>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex justify-center">
            <button
              className="px-8 h-12 text-base bg-[#171717] text-white hover:bg-[#2a2a2a] transition-colors flex items-center gap-2 font-medium"
              onClick={() => router.push('/')}
            >
              <ShoppingBag className="w-4 h-4" />
              Continue Shopping
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default PaymentSuccess;
