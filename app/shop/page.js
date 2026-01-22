"use client";
import Header from "../components/Header";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Package, ArrowLeft, RefreshCw, Filter, X, Check } from "lucide-react";
import ProductCard from "../components/ProductCard";
import EditProductModal from "../components/EditProductModal";
import useAuthStore from "../../lib/store/authStore";
import { toast } from "@/hooks/use-toast";
import Link from "next/link";

function ShopContent() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [sortBy, setSortBy] = useState("featured");
  const [sortOrder, setSortOrder] = useState("desc");
  const [editingProduct, setEditingProduct] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  
  const [tempFilters, setTempFilters] = useState({
    category: "",
    bestseller: "",
    minPrice: "",
    maxPrice: ""
  });
  
  const [appliedFilters, setAppliedFilters] = useState({
    category: "",
    bestseller: "",
    minPrice: "",
    maxPrice: ""
  });

  const { token } = useAuthStore();
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get('search');

  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
  const productsPerPage = 8;

  const categories = [
    { value: "", label: "All Categories" },
    { value: "Handbags", label: "Handbags" },
    { value: "Shoulder Bags", label: "Shoulder Bags" },
    { value: "Tote Bags", label: "Tote Bags" },
    { value: "Clutches", label: "Clutches" },
    { value: "Evening", label: "Evening" },
    { value: "Travel", label: "Travel" },
    { value: "Accessories", label: "Accessories" }
  ];

  useEffect(() => {
    fetchProducts();
  }, [currentPage, searchQuery, sortBy, sortOrder, appliedFilters]);

  useEffect(() => {
    if (showFilters) {
      setTempFilters({ ...appliedFilters });
    }
  }, [showFilters, appliedFilters]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      
      let apiUrl = `${BACKEND_URL}/api/products?page=${currentPage}&limit=${productsPerPage}`;
      
      if (searchQuery) {
        apiUrl += `&search=${encodeURIComponent(searchQuery)}`;
      }
      
      if (sortBy && sortOrder) {
        apiUrl += `&sortBy=${sortBy}&sortOrder=${sortOrder}`;
      }
      
      if (appliedFilters.category) {
        apiUrl += `&category=${encodeURIComponent(appliedFilters.category)}`;
      }
      if (appliedFilters.bestseller) {
        apiUrl += `&bestseller=${appliedFilters.bestseller}`;
      }
      if (appliedFilters.minPrice) {
        apiUrl += `&minPrice=${appliedFilters.minPrice}`;
      }
      if (appliedFilters.maxPrice) {
        apiUrl += `&maxPrice=${appliedFilters.maxPrice}`;
      }
      
      console.log('Fetching products from:', apiUrl);
      
      const response = await fetch(apiUrl);
      const data = await response.json();
      
      console.log('Products API response:', data);
      
      if (data.success) {
        const products = data.data.products || [];
        const pagination = data.data.pagination || {};
        
        setProducts(products);
        setTotalPages(pagination.totalPages || 1);
        setTotalProducts(pagination.totalProducts || 0);
      } else {
        setProducts([]);
        setTotalPages(1);
        setTotalProducts(0);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
      setTotalPages(1);
      setTotalProducts(0);
    } finally {
      setLoading(false);
    }
  };

  const handleTempFilterChange = (key, value) => {
    setTempFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  
  const applyFilters = () => {
    setAppliedFilters({ ...tempFilters });
    setCurrentPage(1); 
    setShowFilters(false); 
    toast({ title: 'Filters applied successfully!' });
  };

  
  const clearAllFilters = () => {
    const emptyFilters = {
      category: "",
      bestseller: "",
      minPrice: "",
      maxPrice: ""
    };
    setTempFilters(emptyFilters);
    setAppliedFilters(emptyFilters);
    setCurrentPage(1);
    toast({ title: 'All filters cleared!' });
  };

  const clearAppliedFilter = (key) => {
    const newFilters = { ...appliedFilters, [key]: "" };
    setAppliedFilters(newFilters);
    setCurrentPage(1);
  };

  const hasActiveFilters = () => {
    return appliedFilters.category || appliedFilters.bestseller || appliedFilters.minPrice || appliedFilters.maxPrice;
  };

  const hasUnsavedChanges = () => {
    return JSON.stringify(tempFilters) !== JSON.stringify(appliedFilters);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setIsEditModalOpen(true);
  };

  const handleDeleteProduct = async (product) => {
    if (!token) {
      toast({ title: 'Authentication required' });
      return;
    }

    if (!confirm(`Are you sure you want to delete "${product.title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`${BACKEND_URL}/api/products/${product._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (data.success) {
        toast({ title: 'Product deleted successfully!' });
        fetchProducts();
      } else {
        throw new Error(data.message || 'Failed to delete product');
      }
    } catch (error) {
      console.error('Delete product error:', error);
      toast({ title: error.message || 'Failed to delete product' });
    }
  };

  const handleProductUpdate = (updatedProduct) => {
    setProducts(prev => prev.map(p => 
      p._id === updatedProduct._id ? updatedProduct : p
    ));
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSortChange = (e) => {
    const value = e.target.value;
    if (value === "price-low") {
      setSortBy("price");
      setSortOrder("asc");
    } else if (value === "price-high") {
      setSortBy("price");
      setSortOrder("desc");
    } else if (value === "newest") {
      setSortBy("createdAt");
      setSortOrder("desc");
    } else {
      setSortBy("featured");
      setSortOrder("desc");
    }
  };

  const getPageTitle = () => {
    if (searchQuery) {
      return searchQuery.charAt(0).toUpperCase() + searchQuery.slice(1);
    }
    return "León Bianca Collection";
  };

  const getPageDescription = () => {
    if (searchQuery) {
      return `${totalProducts} products found for "${searchQuery}"`;
    }
    return `${totalProducts} exquisite pieces`;
  };

  if (loading) {
    return (
      <main className="pt-16">
        <Loader text="Loading products..." />
      </main>
    );
  }

  return (
    <main className="pt-[125px]">
      {/* Page Title Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pt-4 pb-3 text-center">
        <h1 className="text-3xl md:text-4xl font-light tracking-wide mb-2">
          {getPageTitle()}
        </h1>
        <p className="text-sm text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Shop our range of designer women's bags online. From satchels to small going out bags, discover the latest in luxury ladies' handbags.
        </p>
      </section>

      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-8 pt-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-5">
          <div>
            {hasActiveFilters() && (
              <div className="flex flex-wrap gap-2">
                {appliedFilters.category && (
                  <span className="bg-gray-800 text-white px-3 py-1 text-sm flex items-center gap-1">
                    Category: {categories.find(c => c.value === appliedFilters.category)?.label}
                    <button
                      onClick={() => clearAppliedFilter('category')}
                      className="text-white hover:text-gray-200 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {appliedFilters.bestseller && (
                  <span className="bg-gray-800 text-white px-3 py-1 text-sm flex items-center gap-1">
                    Bestseller Only
                    <button
                      onClick={() => clearAppliedFilter('bestseller')}
                      className="text-white hover:text-gray-200 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {appliedFilters.minPrice && (
                  <span className="bg-gray-800 text-white px-3 py-1 text-sm flex items-center gap-1">
                    Min: ${appliedFilters.minPrice}
                    <button
                      onClick={() => clearAppliedFilter('minPrice')}
                      className="text-white hover:text-gray-200 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {appliedFilters.maxPrice && (
                  <span className="bg-gray-800 text-white px-3 py-1 text-sm flex items-center gap-1">
                    Max: ${appliedFilters.maxPrice}
                    <button
                      onClick={() => clearAppliedFilter('maxPrice')}
                      className="text-white hover:text-gray-200 ml-1"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                )}
                {hasActiveFilters() && (
                  <button
                    onClick={clearAllFilters}
                    className="text-gray-600 hover:text-gray-900 text-sm flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />
                    Clear All
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <select 
              className="border border-gray-300 px-3 py-2.5 text-sm focus:outline-none focus:border-gray-900 min-w-[180px]"
              value={sortBy === "price" ? (sortOrder === "asc" ? "price-low" : "price-high") : sortBy}
              onChange={handleSortChange}
            >
              <option value="featured">Sort by: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 border border-gray-300 px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors"
            >
              <Filter className="w-4 h-4" />
              Filters
              {hasActiveFilters() && (
                <span className="bg-black text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                  !
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Filters Panel */}
        {showFilters && (
          <div className="mt-6 bg-white p-6 border border-gray-200 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Filter Products</h3>
              <div className="flex items-center gap-3">
                {hasUnsavedChanges() && (
                  <span className="text-xs text-orange-600 bg-orange-50 px-2 py-1">
                    Unsaved changes
                  </span>
                )}
                <button
                  onClick={() => setShowFilters(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Category
                </label>
                <select
                  value={tempFilters.category}
                  onChange={(e) => handleTempFilterChange('category', e.target.value)}
                  className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-gray-900"
                >
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Bestseller Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bestseller
                </label>
                <select
                  value={tempFilters.bestseller}
                  onChange={(e) => handleTempFilterChange('bestseller', e.target.value)}
                  className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-gray-900"
                >
                  <option value="">All Products</option>
                  <option value="true">Bestsellers Only</option>
                </select>
              </div>

              {/* Min Price Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Min Price ($)
                </label>
                <input
                  type="number"
                  value={tempFilters.minPrice}
                  onChange={(e) => handleTempFilterChange('minPrice', e.target.value)}
                  placeholder="0"
                  className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-gray-900"
                  min="0"
                />
              </div>

              {/* Max Price Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Max Price ($)
                </label>
                <input
                  type="number"
                  value={tempFilters.maxPrice}
                  onChange={(e) => handleTempFilterChange('maxPrice', e.target.value)}
                  placeholder="10000"
                  className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-gray-900"
                  min="0"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-between items-center pt-4 border-t border-gray-200">
              <button
                onClick={clearAllFilters}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium px-4 py-2 hover:bg-gray-50 transition-colors"
              >
                <X className="w-4 h-4" />
                Clear All Filters
              </button>
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowFilters(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={applyFilters}
                  disabled={!hasUnsavedChanges()}
                  className="flex items-center gap-2 px-6 py-2 bg-black text-white hover:bg-gray-800 transition-colors font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  <Check className="w-4 h-4" />
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* products grid */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-12">
        {products.length === 0 ? (
          <div className="text-center py-16">
            <div className="flex justify-center mb-6">
              <Package className="w-16 h-16 text-gray-400" />
            </div>
            <h2 className="text-2xl font-semibold mb-4">No Products Found</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              {searchQuery 
                ? `We couldn't find any products matching "${searchQuery}"`
                : "We couldn't find any products matching your criteria."
              }
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {hasActiveFilters() && (
                <button 
                  onClick={clearAllFilters}
                  className="flex items-center gap-2 bg-black text-white px-6 py-3 font-medium hover:bg-gray-800 transition"
                >
                  <X className="w-4 h-4" />
                  Clear Filters
                </button>
              )}
              {searchQuery ? (
                <button 
                  onClick={() => window.location.href = '/shop'} 
                  className="flex items-center gap-2 bg-black text-white px-6 py-3 font-medium hover:bg-gray-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  View All Products
                </button>
              ) : (
                <Link href="/shop">
                  <button className="flex items-center gap-2 bg-black text-white px-6 py-3 font-medium hover:bg-gray-800 transition">
                    <ArrowLeft className="w-4 h-4" />
                    Browse All Products
                  </button>
                </Link>
              )}
              <button 
                onClick={() => window.location.reload()} 
                className="flex items-center gap-2 border border-gray-300 px-6 py-3 font-medium hover:bg-gray-50 transition"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh Page
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product._id}
                  product={product}
                  onEdit={handleEditProduct}
                  onDelete={handleDeleteProduct}
                />
              ))}
            </div>

            {/* pagination */}
            {totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center space-x-3">
                <button 
                  className="p-2 text-gray-500 hover:bg-gray-100 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-300"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <div className="inline-flex items-center divide-x border border-gray-200">
                  {[...Array(totalPages)].map((_, index) => (
                    <button
                      key={index + 1}
                      className={`px-4 py-2 transition-colors duration-200 ${
                        currentPage === index + 1
                          ? 'bg-[#b9965d] text-white font-medium'
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                      onClick={() => handlePageChange(index + 1)}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
                
                <button 
                  className="p-2 text-gray-500 hover:bg-gray-100 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-300"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Edit Product Modal */}
      <EditProductModal
        product={editingProduct}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingProduct(null);
        }}
        onUpdate={handleProductUpdate}
      />
    </main>
  );
}

function ShopLoading() {
  return (
    <main className="pt-16">
      <Loader text="Loading collection..." />
    </main>
  );
}

export default function ShopPage() {
  return (
    <div className="min-h-screen bg-white text-gray-900">
      <Header />
      <Suspense fallback={<ShopLoading />}>
        <ShopContent />
      </Suspense>
      <Footer />
    </div>
  );
}