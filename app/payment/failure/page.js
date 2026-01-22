"use client";

import { useState, useEffect } from 'react';
import { XCircle, AlertTriangle, RefreshCw, ShoppingCart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Header from '../../components/Header';
import Footer from '../../components/Footer';
import useCartStore from '../../../lib/store/cartStore';

const PaymentFailed = () => {
  const router = useRouter();
  const { cart } = useCartStore();
  const [cartItems, setCartItems] = useState([]);

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  useEffect(() => {
    // Transform cart data for display
    if (cart?.items) {
      const items = cart.items.map(item => {
        const product = item.productId || item.product;
        const variant = item.variant;

        let imageUrl = '/images/placeholder.jpg';

        // Try to get image from variant first, then product
        let img = null;
        if (variant?.images?.length > 0) {
          img = variant.images[0];
        } else if (product?.images?.length > 0) {
          img = product.images[0];
        }

        if (img) {
          imageUrl = img.startsWith('http') ? img : `${BACKEND_URL}${img}`;
        }

        return {
          id: item._id,
          name: product?.title || product?.name || 'Product',
          image: imageUrl,
          size: variant?.size || item.size || 'One Size',
          color: variant?.colorName || variant?.color || item.color || 'Default',
          quantity: item.quantity,
          price: item.priceAtAdd || variant?.price || product?.price || 0,
          total: item.itemTotal || ((item.priceAtAdd || variant?.price || product?.price || 0) * item.quantity)
        };
      });

      setCartItems(items);
    }
  }, [cart, BACKEND_URL]);

  const handleRetryPayment = () => {
    // TODO: STRIPE RETRY LOGIC
    // After Stripe integration, this will:
    // 1. Validate cart is still valid
    // 2. Create new Stripe checkout session with same items
    // 3. Redirect user to Stripe hosted checkout page
    // 4. Stripe will redirect back to /payment-success or /payment-failure

    // For now, redirect back to order overview
    router.push('/order/overview');
  };

  const orderTotal = cart?.total || 0;

  return (
    <div className="min-h-screen bg-white">
      <Header hideCategories={true} />
      <div className="pt-16">
        <div className="max-w-xl mx-auto py-12 px-4">
          {/* Error Header */}
          <div className="text-center mb-10">
            <div className="relative inline-flex items-center justify-center mb-6">
              {/* Pulsing Animation */}
              <div className="absolute w-24 h-24 bg-red-500/20 rounded-full animate-pulse" />
              <div className="absolute w-20 h-20 bg-red-500/30 rounded-full animate-ping" />
              {/* Icon Container */}
              <div className="relative w-16 h-16 bg-red-50 rounded-full flex items-center justify-center z-10">
                <XCircle className="w-10 h-10 text-red-500" strokeWidth={2} />
              </div>
            </div>
            <h1 className="text-3xl md:text-4xl text-[#171717] font-semibold mb-3">
              Payment Unsuccessful
            </h1>
            <p className="text-gray-600 text-lg max-w-md mx-auto leading-relaxed">
              We couldn't process your payment. Please check your payment details and try again.
            </p>
          </div>

          {/* Error Notice */}
          <div className="bg-red-50 border border-red-200 p-5 mb-6">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-[#171717] mb-1">
                  Transaction could not be completed
                </p>
                <p className="text-sm text-gray-600">
                  Your card may have been declined or there may be an issue with your payment provider.
                  No charges have been made to your account.
                </p>
              </div>
            </div>
          </div>

          {/* Items Summary Card */}
          {cartItems.length > 0 && (
            <div className="bg-white border border-gray-200 shadow-sm p-6 mb-8">
              <h2 className="text-lg text-[#171717] font-semibold mb-5">Items in Your Cart</h2>

              <div className="space-y-4 mb-6">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative w-14 h-14 bg-gray-100 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#171717] truncate">{item.name}</p>
                      <p className="text-xs text-gray-600">
                        {item.size} · {item.color} · Qty: {item.quantity}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-[#171717]">
                      ${item.total.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex justify-between text-base font-semibold">
                  <span className="text-[#171717]">Total</span>
                  <span className="text-[#171717]">${orderTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <button
              className="flex-1 h-12 text-base border border-gray-300 text-[#171717] hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 font-medium"
              onClick={() => router.push('/cart')}
            >
              <ShoppingCart className="w-4 h-4" />
              Return to Cart
            </button>
            <button
              className="flex-1 h-12 text-base bg-[#171717] text-white hover:bg-[#2a2a2a] transition-colors flex items-center justify-center gap-2 font-medium"
              onClick={handleRetryPayment}
            >
              <RefreshCw className="w-4 h-4" />
              Retry Payment
            </button>
          </div>

          {/* Help Text */}
          <p className="text-center text-sm text-gray-600">
            Need help? Contact our support team at{' '}
            <a href="mailto:support@leonbianca.com" className="text-[#b9965d] hover:underline">
              support@leonbianca.com
            </a>
          </p>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default PaymentFailed;
