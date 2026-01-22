"use client";

import { Package } from 'lucide-react';
import CartItemCard from './CartItemCard';

const OrderDetailsSection = ({ 
  items, 
  expectedDelivery,
  onQuantityChange, 
  onRemove 
}) => {
  return (
    <div className="bg-white border border-gray-200 shadow-sm rounded">
      <div className="p-4 md:p-6 border-b border-gray-200">
        <h2 className="text-lg md:text-xl text-[#171717] font-semibold">Order Details</h2>
        <p className="text-xs md:text-sm text-gray-600 mt-1">
          {items.length} {items.length === 1 ? 'item' : 'items'} in your order
        </p>
      </div>
      
      <div className="px-4 md:px-6">
        {items.map((item) => (
          <CartItemCard
            key={item.id}
            item={item}
            onQuantityChange={onQuantityChange}
            onRemove={onRemove}
          />
        ))}
      </div>

      {/* Expected Delivery */}
      <div className="p-4 md:p-6 bg-gray-50 rounded-b">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 md:w-10 md:h-10 bg-[#b9965d]/10 flex items-center justify-center rounded">
            <Package className="w-4 h-4 md:w-5 md:h-5 text-[#b9965d]" />
          </div>
          <div>
            <p className="text-xs md:text-sm text-gray-600">Expected Delivery</p>
            <p className="font-medium text-sm md:text-base text-[#171717]">{expectedDelivery}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailsSection;
