"use client";

import { Minus, Plus, Trash2 } from 'lucide-react';
import Image from 'next/image';

const CartItemCard = ({ item, onQuantityChange, onRemove }) => {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  const handleDecrease = () => {
    if (item.quantity > 1) {
      onQuantityChange(item.id, item.quantity - 1);
    }
  };

  const handleIncrease = () => {
    onQuantityChange(item.id, item.quantity + 1);
  };

  return (
    <div className="py-4 md:py-6 border-b border-gray-200 last:border-0">
      <div className="flex gap-3 md:gap-4">
        {/* Product Image */}
        <div className="relative w-20 h-20 md:w-24 md:h-24 shrink-0 bg-gray-100 overflow-hidden rounded">
          <Image
            src={item.image}
            alt={item.name}
            fill
            className="object-cover"
          />
        </div>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-2 md:gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-[#171717] text-sm md:text-base mb-1 md:mb-2 line-clamp-2">
                {item.name}
              </h3>
              
              <div className="flex flex-col md:flex-row md:flex-wrap md:items-center gap-1 md:gap-3 text-xs md:text-sm text-gray-600">
                <span>Size: <span className="text-[#171717]">{item.size}</span></span>
                <span className="flex items-center gap-1.5">
                  Color: 
                  <span 
                    className="inline-block w-3 h-3 md:w-4 md:h-4 rounded-full border border-gray-300"
                    style={{ backgroundColor: item.color.hex }}
                    title={item.color.name}
                  />
                  <span className="text-[#171717]">{item.color.name}</span>
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="text-left md:text-right">
              <p className="font-medium text-[#171717] text-base md:text-lg">
                {formatPrice(item.price)}
              </p>
              {item.pricePerUnit && (
                <p className="text-xs text-gray-500 mt-0.5 md:mt-1">
                  {formatPrice(item.pricePerUnit)} each
                </p>
              )}
            </div>
          </div>

          {/* Quantity Controls */}
          <div className="flex items-center gap-3 md:gap-4 mt-3 md:mt-4">
            <div className="flex items-center border border-gray-300 overflow-hidden rounded">
              <button
                onClick={handleDecrease}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-600 active:bg-gray-200"
                aria-label="Decrease quantity"
              >
                <Minus className="w-3 h-3 md:w-4 md:h-4" />
              </button>
              
              <span className="w-10 text-center text-sm font-medium text-[#171717]">
                {item.quantity}
              </span>
              
              <button
                onClick={handleIncrease}
                className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 transition-colors text-gray-600 active:bg-gray-200"
                aria-label="Increase quantity"
              >
                <Plus className="w-3 h-3 md:w-4 md:h-4" />
              </button>
            </div>

            {/* Remove Button */}
            <button
              onClick={() => onRemove(item.id)}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors min-h-[44px]"
              aria-label="Remove item"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartItemCard;
