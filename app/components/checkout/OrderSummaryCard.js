"use client";

import { Tag } from 'lucide-react';

const OrderSummaryCard = ({ summary }) => {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  return (
    <div className="bg-white border border-gray-200 shadow-sm p-6">
      <h3 className="text-lg text-[#171717] font-semibold mb-5">Order Summary</h3>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Subtotal</span>
          <span className="text-[#171717]">{formatPrice(summary.subtotal)}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Shipping</span>
          <span className="text-[#171717]">
            {summary.shipping === 0 ? (
              <span className="text-[#10b981]">Complimentary</span>
            ) : (
              formatPrice(summary.shipping)
            )}
          </span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-gray-600">Tax</span>
          <span className="text-[#171717]">{formatPrice(summary.tax)}</span>
        </div>

        {summary.discount && (
          <>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total (Pre-discount)</span>
              <span className="text-gray-500 line-through">{formatPrice(summary.preDiscountTotal || (summary.subtotal + summary.tax + summary.shipping))}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="flex items-center gap-1.5 text-[#10b981]">
                <Tag className="w-3.5 h-3.5" />
                Discount ({summary.discount.code})
              </span>
              <span className="text-[#10b981]">-{formatPrice(summary.discount.amount)}</span>
            </div>
          </>
        )}

        <div className="border-t border-gray-200 pt-4 mt-4">
          <div className="flex justify-between">
            <span className="text-lg text-[#171717] font-semibold">Total</span>
            <span className="text-2xl text-[#171717] font-semibold">{formatPrice(summary.total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSummaryCard;
