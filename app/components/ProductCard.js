"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Edit, Trash2, Check } from "lucide-react";
import WishlistButton from "./WishlistButton";
import useAuthStore from "../../lib/store/authStore";
import useCartStore from "../../lib/store/cartStore";
import useWishlistStore from "../../lib/store/wishlistStore";

export default function ProductCard({ product, onEdit, onDelete }) {
  const [isHovered, setIsHovered] = useState(false);
  
  const { isAdmin, isAuthenticated } = useAuthStore();
  const { 
    isProductInCart, 
    getCartItemsByProductId,
    isProductInGuestCart,
    getGuestCartItemsByProductId
  } = useCartStore();
  const { isInWishlist } = useWishlistStore();
  
  const userIsAdmin = isAdmin();
  
  // Get first variant for display
  const firstVariant = product.variants && product.variants.length > 0 ? product.variants[0] : null;
  
  // Check if product is in cart (any variant) - support both authenticated and guest cart
  const isInCart = isAuthenticated() 
    ? isProductInCart(product._id)
    : isProductInGuestCart(product._id);
    
  const cartItems = isAuthenticated()
    ? getCartItemsByProductId(product._id)
    : getGuestCartItemsByProductId(product._id);
  
  // Calculate total quantity across all variants
  const totalCartQuantity = cartItems.reduce((total, item) => total + item.quantity, 0);

  // Local state for immediate UI update
  const [localIsInCart, setLocalIsInCart] = useState(isInCart);
  const [localCartQuantity, setLocalCartQuantity] = useState(totalCartQuantity);

  // Sync with store when cart changes (both authenticated and guest)
  useEffect(() => {
    const currentIsInCart = isAuthenticated() 
      ? isProductInCart(product._id)
      : isProductInGuestCart(product._id);
      
    const items = isAuthenticated()
      ? getCartItemsByProductId(product._id)
      : getGuestCartItemsByProductId(product._id);
      
    setLocalIsInCart(currentIsInCart);
    setLocalCartQuantity(items.reduce((total, item) => total + item.quantity, 0));
  }, [isInCart, product._id, getCartItemsByProductId, isAuthenticated, isProductInCart, isProductInGuestCart, getGuestCartItemsByProductId]);

  const formatPrice = (price) => {
    return `$${price?.toLocaleString() || '0'}`;
  };

  const getProductImage = (product) => {
    // First check if product has variants with images
    if (product.variants && product.variants.length > 0) {
      const firstVariant = product.variants[0];
      if (firstVariant.images && firstVariant.images.length > 0) {
        return firstVariant.images[0];
      }
    }
    
    // Then check product level images
    if (product.images && product.images.length > 0) {
      return product.images[0];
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
    return fallbackImages[product.category] || '/images/product1.png';
  };

  const getSlugFromCategory = (category) => {
    const slugMap = {
      'Handbags': 'handbags',
      'Handbag': 'handbags',
      'Shoulder Bags': 'shoulder',
      'Tote Bags': 'tote',
      'Clutches': 'clutch',
      'Clutch': 'clutch',
      'Evening': 'evening',
      'Travel': 'travel',
      'Travel Bags': 'travel',
      'Accessories': 'accessories'
    };
    return slugMap[category] || 'handbags';
  };

  const handleEdit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onEdit(product);
  };

  const handleDelete = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onDelete(product);
  };

  // Get total available stock across all variants
  const getTotalAvailableStock = () => {
    if (!product.variants || product.variants.length === 0) {
      return product.stockQuantity || 0;
    }
    return product.variants.reduce((total, variant) => total + (variant.stockQuantity || 0), 0);
  };

  const totalAvailableStock = getTotalAvailableStock();

  return (
    <div 
      className="bg-white border border-gray-100 shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300 relative"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link href={`/shop/${getSlugFromCategory(product.category)}/${product._id}`} className="block">
        <div className="relative w-full h-48 sm:h-56 md:h-64 bg-gray-50 overflow-hidden">
          <Image
            src={getProductImage(product)}
            alt={product.title}
            fill
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 50vw"
            unoptimized={true}
          />

          <div className="absolute top-2 right-2 md:top-3 md:right-3">
            <WishlistButton 
              product={product} 
              selectedVariant={firstVariant}
              size="sm" 
            />
          </div>

          {userIsAdmin && isHovered && (
            <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg border border-gray-200">
              <button
                onClick={handleEdit}
                className="text-gray-700 hover:text-black hover:bg-gray-100 p-2 rounded-full transition-all duration-200"
                title="Edit Product"
              >
                <Edit className="w-4 h-4" />
              </button>
              <div className="w-px bg-gray-300"></div>
              <button
                onClick={handleDelete}
                className="text-gray-700 hover:text-red-600 hover:bg-gray-100 p-2 rounded-full transition-all duration-200"
                title="Delete Product"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          )}

          {product.bestseller && (
            <div className="absolute left-2 bottom-2 md:left-3 md:bottom-3 text-xs bg-[#b9965d] text-white px-2 py-1">
              Best Seller
            </div>
          )}

          {totalAvailableStock === 0 && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="text-white text-xs md:text-sm font-semibold bg-black/70 px-3 py-1 rounded">
                Out of Stock
              </span>
            </div>
          )}
        </div>

        <div className="p-3 md:p-4">
          <div className="mb-2">
            <h3 className="font-medium text-sm md:text-base text-gray-900 line-clamp-2">{product.title}</h3>
            <p className="text-xs text-gray-500 mt-1">{product.category}</p>
          </div>

          <div className="flex items-center justify-between mt-2">
            <div className="text-base md:text-lg font-semibold text-gray-900">
              {formatPrice(product.price)}
            </div>
            {product.variants && product.variants.length > 1 && (
              <p className="text-xs text-gray-500">
                {product.variants.length} colors
              </p>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}