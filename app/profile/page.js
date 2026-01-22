"use client";
import { useEffect, useState } from "react";
import Header from "../components/Header";
import Loader from "../components/Loader";
import Footer from "../components/Footer";
import useAuthStore from "../../lib/store/authStore";
import useWishlistStore from "../../lib/store/wishlistStore";
import useCartStore from "../../lib/store/cartStore";
import {
  User,
  Mail,
  Calendar,
  Phone,
  LogOut,
  MapPin,
  Package,
  Heart,
  Settings,
  Trash2,
  ShoppingCart,
  Check,
  Edit,
  X,
  Save,
  Lock,
  Shield,
  ChevronRight
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "@/hooks/use-toast";
import Image from "next/image";
import Link from "next/link";

export default function ProfilePage() {
  const { user, logout, getUserProfile, isAuthenticated, token, checkTokenExpiry } = useAuthStore();
  const { wishlistItems, removeFromWishlist, clearWishlist } = useWishlistStore();
  const { addToCart, isProductInCart, getCartItemByProductId } = useCartStore();
  const [isLoading, setIsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('profile');
  const [addingToCart, setAddingToCart] = useState({});
  const [orders, setOrders] = useState([]);
  const [address, setAddress] = useState(null);
  const [isOrdersLoading, setIsOrdersLoading] = useState(false);
  const [isAddressLoading, setIsAddressLoading] = useState(false);

  // Modals
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isOrderDetailModalOpen, setIsOrderDetailModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Form Data
  const [editProfileFormData, setEditProfileFormData] = useState({
    name: "",
    phone: "",
    countryCode: "+1",
    dateOfBirth: "",
    showCodeSearch: false,
    codeSearchQuery: ""
  });

  const [addressFormData, setAddressFormData] = useState({
    street: "",
    city: "",
    state: "",
    country: "",
    zipCode: "",
    phone: "",
    countryCode: "+1"
  });

  const router = useRouter();
  const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

  // Helper function to parse phone number
  const parsePhoneNumber = (fullPhone) => {
    if (!fullPhone) return { countryCode: '+1', phone: '' };
    
    // Comprehensive list of all country codes (sorted by length, longest first)
    const countryCodes = [
      '+1268', '+1264', '+1784', '+1869', '+1758', '+1721', '+1345', '+1242', '+1246', '+1441', '+1473', '+1649', '+1664', '+1876',
      '+971', '+966', '+993', '+992', '+998', '+995', '+994', '+996', '+880', '+375', '+359', '+387', '+977', '+975', '+507', '+595', 
      '+850', '+856', '+853', '+852', '+855', '+233', '+224', '+245', '+220', '+240', '+242', '+243', '+253', '+225', '+226', '+227', 
      '+228', '+229', '+231', '+232', '+234', '+235', '+236', '+237', '+238', '+239', '+241', '+244', '+248', '+249', '+250', '+251', 
      '+252', '+254', '+255', '+256', '+257', '+258', '+260', '+261', '+262', '+263', '+264', '+265', '+266', '+267', '+268', '+269',
      '+27', '+290', '+291', '+297', '+298', '+299', '+30', '+31', '+32', '+33', '+34', '+350', '+351', '+352', '+353', '+354', '+355', 
      '+356', '+357', '+358', '+359', '+36', '+370', '+371', '+372', '+373', '+374', '+375', '+376', '+377', '+378', '+380', '+381', 
      '+382', '+383', '+385', '+386', '+387', '+389', '+39', '+40', '+41', '+420', '+421', '+423', '+43', '+44', '+45', '+46', '+47', 
      '+48', '+49', '+500', '+501', '+502', '+503', '+504', '+505', '+506', '+509', '+51', '+52', '+53', '+54', '+55', '+56', '+57', 
      '+58', '+590', '+591', '+592', '+593', '+594', '+595', '+596', '+597', '+598', '+599', '+60', '+61', '+62', '+63', '+64', '+65', 
      '+66', '+670', '+672', '+673', '+674', '+675', '+676', '+677', '+678', '+679', '+680', '+681', '+682', '+683', '+684', '+685', 
      '+686', '+687', '+688', '+689', '+690', '+691', '+692', '+7', '+81', '+82', '+84', '+850', '+852', '+853', '+855', '+856', '+86', 
      '+880', '+886', '+90', '+91', '+92', '+93', '+94', '+95', '+960', '+961', '+962', '+963', '+964', '+965', '+966', '+967', '+968', 
      '+970', '+971', '+972', '+973', '+974', '+975', '+976', '+977', '+98', '+992', '+993', '+994', '+995', '+996', '+998', '+1'
    ];
    
    // Try to match country code
    for (const code of countryCodes) {
      if (fullPhone.startsWith(code)) {
        return {
          countryCode: code,
          phone: fullPhone.substring(code.length).trim() // Remove any spaces
        };
      }
    }
    
    // If no match and starts with +, extract code manually
    if (fullPhone.startsWith('+')) {
      const match = fullPhone.match(/^(\+\d{1,4})(.*)$/);
      if (match) {
        return {
          countryCode: match[1],
          phone: match[2].trim()
        };
      }
    }
    
    // Default: treat entire number as phone with +1
    return { countryCode: '+1', phone: fullPhone.replace(/^\+/, '') };
  };

  // Helper function to format phone number for display
  const formatPhoneNumber = (fullPhone) => {
    if (!fullPhone) return 'Not provided';
    
    const { countryCode, phone } = parsePhoneNumber(fullPhone);
    if (!phone) return countryCode;
    
    return (
      <span className="inline-flex items-center gap-2">
        <span className="font-semibold text-gray-700">{countryCode}</span>
        <span className="text-gray-400">|</span>
        <span>{phone}</span>
      </span>
    );
  };

  // Phone number length validation by country code
  const getPhoneNumberLength = (countryCode) => {
    const phoneLengths = {
      '+1': { min: 10, max: 10, name: 'USA/Canada' },
      '+7': { min: 10, max: 10, name: 'Russia/Kazakhstan' },
      '+20': { min: 10, max: 10, name: 'Egypt' },
      '+27': { min: 9, max: 9, name: 'South Africa' },
      '+30': { min: 10, max: 10, name: 'Greece' },
      '+31': { min: 9, max: 9, name: 'Netherlands' },
      '+32': { min: 9, max: 9, name: 'Belgium' },
      '+33': { min: 9, max: 9, name: 'France' },
      '+34': { min: 9, max: 9, name: 'Spain' },
      '+36': { min: 9, max: 9, name: 'Hungary' },
      '+39': { min: 10, max: 10, name: 'Italy' },
      '+40': { min: 9, max: 9, name: 'Romania' },
      '+41': { min: 9, max: 9, name: 'Switzerland' },
      '+43': { min: 10, max: 11, name: 'Austria' },
      '+44': { min: 10, max: 10, name: 'UK' },
      '+45': { min: 8, max: 8, name: 'Denmark' },
      '+46': { min: 9, max: 9, name: 'Sweden' },
      '+47': { min: 8, max: 8, name: 'Norway' },
      '+48': { min: 9, max: 9, name: 'Poland' },
      '+49': { min: 10, max: 11, name: 'Germany' },
      '+51': { min: 9, max: 9, name: 'Peru' },
      '+52': { min: 10, max: 10, name: 'Mexico' },
      '+53': { min: 8, max: 8, name: 'Cuba' },
      '+54': { min: 10, max: 10, name: 'Argentina' },
      '+55': { min: 10, max: 11, name: 'Brazil' },
      '+56': { min: 9, max: 9, name: 'Chile' },
      '+57': { min: 10, max: 10, name: 'Colombia' },
      '+58': { min: 10, max: 10, name: 'Venezuela' },
      '+60': { min: 9, max: 10, name: 'Malaysia' },
      '+61': { min: 9, max: 9, name: 'Australia' },
      '+62': { min: 10, max: 12, name: 'Indonesia' },
      '+63': { min: 10, max: 10, name: 'Philippines' },
      '+64': { min: 9, max: 10, name: 'New Zealand' },
      '+65': { min: 8, max: 8, name: 'Singapore' },
      '+66': { min: 9, max: 9, name: 'Thailand' },
      '+81': { min: 10, max: 10, name: 'Japan' },
      '+82': { min: 10, max: 11, name: 'South Korea' },
      '+84': { min: 9, max: 10, name: 'Vietnam' },
      '+86': { min: 11, max: 11, name: 'China' },
      '+90': { min: 10, max: 10, name: 'Turkey' },
      '+91': { min: 10, max: 10, name: 'India' },
      '+92': { min: 10, max: 10, name: 'Pakistan' },
      '+93': { min: 9, max: 9, name: 'Afghanistan' },
      '+94': { min: 9, max: 9, name: 'Sri Lanka' },
      '+95': { min: 9, max: 10, name: 'Myanmar' },
      '+98': { min: 10, max: 10, name: 'Iran' },
      '+212': { min: 9, max: 9, name: 'Morocco' },
      '+213': { min: 9, max: 9, name: 'Algeria' },
      '+216': { min: 8, max: 8, name: 'Tunisia' },
      '+218': { min: 10, max: 10, name: 'Libya' },
      '+220': { min: 7, max: 7, name: 'Gambia' },
      '+221': { min: 9, max: 9, name: 'Senegal' },
      '+234': { min: 10, max: 10, name: 'Nigeria' },
      '+249': { min: 9, max: 9, name: 'Sudan' },
      '+250': { min: 9, max: 9, name: 'Rwanda' },
      '+251': { min: 9, max: 9, name: 'Ethiopia' },
      '+254': { min: 9, max: 9, name: 'Kenya' },
      '+255': { min: 9, max: 9, name: 'Tanzania' },
      '+256': { min: 9, max: 9, name: 'Uganda' },
      '+351': { min: 9, max: 9, name: 'Portugal' },
      '+352': { min: 9, max: 9, name: 'Luxembourg' },
      '+353': { min: 9, max: 9, name: 'Ireland' },
      '+354': { min: 7, max: 7, name: 'Iceland' },
      '+355': { min: 9, max: 9, name: 'Albania' },
      '+356': { min: 8, max: 8, name: 'Malta' },
      '+357': { min: 8, max: 8, name: 'Cyprus' },
      '+358': { min: 9, max: 10, name: 'Finland' },
      '+370': { min: 8, max: 8, name: 'Lithuania' },
      '+371': { min: 8, max: 8, name: 'Latvia' },
      '+372': { min: 7, max: 8, name: 'Estonia' },
      '+373': { min: 8, max: 8, name: 'Moldova' },
      '+374': { min: 8, max: 8, name: 'Armenia' },
      '+375': { min: 9, max: 9, name: 'Belarus' },
      '+376': { min: 6, max: 6, name: 'Andorra' },
      '+377': { min: 8, max: 9, name: 'Monaco' },
      '+380': { min: 9, max: 9, name: 'Ukraine' },
      '+381': { min: 9, max: 9, name: 'Serbia' },
      '+382': { min: 8, max: 8, name: 'Montenegro' },
      '+385': { min: 9, max: 9, name: 'Croatia' },
      '+386': { min: 8, max: 8, name: 'Slovenia' },
      '+387': { min: 8, max: 8, name: 'Bosnia' },
      '+389': { min: 8, max: 8, name: 'North Macedonia' },
      '+420': { min: 9, max: 9, name: 'Czech Republic' },
      '+421': { min: 9, max: 9, name: 'Slovakia' },
      '+423': { min: 7, max: 7, name: 'Liechtenstein' },
      '+880': { min: 10, max: 10, name: 'Bangladesh' },
      '+886': { min: 9, max: 9, name: 'Taiwan' },
      '+960': { min: 7, max: 7, name: 'Maldives' },
      '+961': { min: 8, max: 8, name: 'Lebanon' },
      '+962': { min: 9, max: 9, name: 'Jordan' },
      '+963': { min: 9, max: 9, name: 'Syria' },
      '+964': { min: 10, max: 10, name: 'Iraq' },
      '+965': { min: 8, max: 8, name: 'Kuwait' },
      '+966': { min: 9, max: 9, name: 'Saudi Arabia' },
      '+967': { min: 9, max: 9, name: 'Yemen' },
      '+968': { min: 8, max: 8, name: 'Oman' },
      '+970': { min: 9, max: 9, name: 'Palestine' },
      '+971': { min: 9, max: 9, name: 'UAE' },
      '+972': { min: 9, max: 9, name: 'Israel' },
      '+973': { min: 8, max: 8, name: 'Bahrain' },
      '+974': { min: 8, max: 8, name: 'Qatar' },
      '+975': { min: 8, max: 8, name: 'Bhutan' },
      '+976': { min: 8, max: 8, name: 'Mongolia' },
      '+977': { min: 10, max: 10, name: 'Nepal' },
      '+992': { min: 9, max: 9, name: 'Tajikistan' },
      '+993': { min: 8, max: 8, name: 'Turkmenistan' },
      '+994': { min: 9, max: 9, name: 'Azerbaijan' },
      '+995': { min: 9, max: 9, name: 'Georgia' },
      '+996': { min: 9, max: 9, name: 'Kyrgyzstan' },
      '+998': { min: 9, max: 9, name: 'Uzbekistan' }
    };
    
    return phoneLengths[countryCode] || { min: 7, max: 15, name: 'Unknown' };
  };

  const validatePhoneLength = (phone, countryCode) => {
    if (!phone) return { valid: true, message: '' };
    
    const { min, max } = getPhoneNumberLength(countryCode);
    const length = phone.length;
    
    if (length < min) {
      return { valid: false, message: `Too short (min ${min} digits)` };
    }
    if (length > max) {
      return { valid: false, message: `Too long (max ${max} digits)` };
    }
    
    return { valid: true, message: `Valid ✓` };
  };

  // Sections available for hash navigation
  const AVAILABLE_SECTIONS = ['profile', 'orders', 'wishlist', 'address'];

  // Initialize active section from URL hash (e.g. /profile#wishlist)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = (window.location.hash || '').replace('#', '');
    if (hash && AVAILABLE_SECTIONS.includes(hash)) {
      setActiveSection(hash);
    }
  }, []);

  // Populate address from user data
  useEffect(() => {
    if (user?.address) {
      const { countryCode, phone } = parsePhoneNumber(user.phone);
      // Clean up invalid state values
      const validState = user.address.state && user.address.state !== '-Select-' ? user.address.state : '';
      setAddress(user.address);
      // Also populate form data for editing
      setAddressFormData({
        street: user.address.street || '',
        city: user.address.city || '',
        state: validState,
        country: user.address.country || '',
        zipCode: user.address.zipCode || '',
        phone: phone,
        countryCode: countryCode
      });
    } else {
      const { countryCode, phone } = parsePhoneNumber(user?.phone);
      setAddress(null);
      setAddressFormData({
        street: '',
        city: '',
        state: '',
        country: '',
        zipCode: '',
        phone: phone,
        countryCode: countryCode
      });
    }
  }, [user]);

  // Keep URL hash in sync with activeSection
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      // replaceState avoids adding extra history entries
      history.replaceState(null, '', `#${activeSection}`);
    } catch (e) {
      // fallback
      window.location.hash = `#${activeSection}`;
    }
  }, [activeSection]);

  // Perform unnecessary API calls check
  // Profile fetch is handled by authStore and is required for up-to-date user info
  useEffect(() => {
    const isExpired = checkTokenExpiry();
    if (isExpired) return;

    if (!isAuthenticated()) {
      toast({ title: "Please login to view profile" });
      
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('redirectAfterLogin', '/profile');
      }
      router.push("/auth");
      return;
    }

    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        // This triggers /auth/me
        const result = await getUserProfile();

        if (!result?.success) {
          // Error handling...
          if (result?.error?.includes('Session expired') || result?.error?.includes('expired') || result?.error?.includes('token')) {
            // ...
          }
        }
      } catch (error) {
        // ...
      } finally {
        setIsLoading(false);
      }
    };

    // Only fetch if we generally need to (e.g. on mount)
    // We can rely on stored user, but typically profile page should show fresh data.
    fetchProfile();
    // Removed [isAuthenticated, getUserProfile...] from deps to avoid re-runs if these change references unimportantly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Fetch orders
  const fetchOrders = async () => {
    // Avoid double fetch if already loading or have data? 
    // Actually we need data for sidebar count. 
    // Just ensure it only runs once.
    if (!token) return;

    try {
      setIsOrdersLoading(true);
      const response = await fetch(`${BACKEND_URL}/api/orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setOrders(data.data?.orders || []);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setIsOrdersLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch orders on local mount, not on every token update if token is stable
    // We check token existence.
    if (token && orders.length === 0) {
      fetchOrders();
    }
    // If we want to refresh when user clicks "Orders" tab, we can do that in the tab handler separately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]); // Keeping token but preventing loop if token changes on refresh?

  // Actually, let's just make it run once on mount if token exists.
  // And maybe when activeSection changes to 'orders' AND we don't have orders? 
  // But we need orders count for sidebar immediately.

  // Wishlist: load on mount for sidebar count


  // Remove the activeSection watcher for wishlist since we load it globally now for sidebar count
  // useEffect(() => {
  //   if (activeSection === 'wishlist' && token) { ... }
  // }, [activeSection, token]);

  const handleLogout = () => {
    logout();
    toast({ title: "Successfully logged out!" });
    router.push("/");
  };

  const handleRemoveFromWishlist = (productId, variantId = null) => {
    (async () => {
      try {
        await removeFromWishlist(productId, variantId);
        toast({ title: 'Removed from wishlist' });
      } catch (e) {
        toast({ title: 'Failed to remove from wishlist' });
      }
    })();
  };

  const handleClearWishlist = () => {
    if (wishlistItems.length === 0) {
      toast({ title: 'Wishlist is already empty' });
      return;
    }

    if (confirm('Are you sure you want to clear your entire wishlist?')) {
      clearWishlist();
      toast({ title: 'Wishlist cleared' });
    }
  };

  const handleAddToCartFromWishlist = async (product) => {
    const isExpired = checkTokenExpiry();
    if (isExpired) {
      toast({ title: 'Session expired. Please login again.' });
      router.push('/auth');
      return;
    }

    if (!isAuthenticated()) {
      toast({ title: 'Please login to add items to cart' });
      router.push('/auth');
      return;
    }

    if (isProductInCart(product._id)) {
      toast({ title: 'This product is already in your cart!' });
      return;
    }

    // Determine productId and snapshot
    const productId = product.product?._id || product._id || product.productId;

    // Try to use any existing snapshot; if variants are not present we need to fetch full product
    let productSnapshot = product.product || product;

    // If snapshot lacks variants but product likely has variants on server, fetch full product
    if (!productSnapshot?.variants || productSnapshot.variants.length === 0) {
      try {
        const resp = await fetch(`${BACKEND_URL}/api/products/${productId}`);
        if (resp.ok) {
          const pdata = await resp.json().catch(() => null);
          if (pdata && pdata.success && pdata.data) {
            productSnapshot = pdata.data;
          }
        }
      } catch (e) {
        console.debug('Failed to fetch full product for wishlist add-to-cart', e);
      }
    }

    let variantId = product.variantId || product.selectedVariant?._id || null;

    // If productSnapshot has variants but no variantId selected, pick the first available
    if (!variantId && productSnapshot?.variants && productSnapshot.variants.length > 0) {
      const availableVariant = productSnapshot.variants.find(v => v.isAvailable !== false && (v.stockQuantity || 0) > 0);
      if (availableVariant) variantId = availableVariant._id;
    }

    // If product has variants and we still don't have a variantId, require user to select on product page
    if (productSnapshot?.variants && productSnapshot.variants.length > 0 && !variantId) {
      toast({ title: 'Please select a product variant on the product page' });
      return;
    }

    // Build a productData object that includes stock info so cartStore can validate locally
    const productDataForCart = {
      ...productSnapshot,
      stockQuantity: product.stock ?? productSnapshot.stockQuantity ?? 0,
      variants: productSnapshot.variants || []
    };

    // Let cartStore.validateStockLocal (called inside addToCart) verify availability
    setAddingToCart(prev => ({ ...prev, [productId]: true }));

    try {
      await addToCart(productId, 1, productDataForCart, variantId);
    } catch (error) {
      if (error.message?.includes('Session expired')) {
        toast({ title: 'Session expired. Please login again.' });
        logout();
        router.push('/auth');
      }
    } finally {
      setAddingToCart(prev => ({ ...prev, [product._id]: false }));
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    const isExpired = checkTokenExpiry();
    if (isExpired) {
      toast({ title: 'Session expired. Please login again.' });
      setIsEditProfileModalOpen(false);
      logout();
      router.push('/auth');
      return;
    }

    if (!token) {
      toast({ title: 'Authentication required' });
      setIsEditProfileModalOpen(false);
      return;
    }

    if (!editProfileFormData.name.trim()) {
      toast({ title: 'Name is required' });
      return;
    }

    // Validate phone number length if phone is provided
    if (editProfileFormData.phone) {
      const validation = validatePhoneLength(editProfileFormData.phone, editProfileFormData.countryCode);
      if (!validation.valid) {
        toast({ title: `Phone number error: ${validation.message}` });
        return;
      }
    }

    try {
      setIsUpdating(true);

      // Combine country code with phone number
      const actualCountryCode = editProfileFormData.countryCode === 'custom' 
        ? (editProfileFormData.customCode || '+')
        : editProfileFormData.countryCode;
      
      const fullPhoneNumber = editProfileFormData.phone.trim() 
        ? `${actualCountryCode}${editProfileFormData.phone.trim()}`
        : '';

      const updateData = {
        name: editProfileFormData.name.trim(),
        phone: fullPhoneNumber,
        dateOfBirth: editProfileFormData.dateOfBirth
      };

      const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          toast({ title: 'Session expired. Please login again.' });
          logout();
          setIsEditProfileModalOpen(false);
          router.push('/auth');
          return;
        }
        throw new Error(data.message || 'Failed to update profile');
      }

      if (data.success) {
        toast({ title: 'Profile updated successfully!' });
        await getUserProfile();
        setIsEditProfileModalOpen(false);
      } else {
        throw new Error(data.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      toast({ title: error.message || 'Failed to update profile' });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateAddress = async (e) => {
    e.preventDefault();

    // Check phone number first - CRITICAL
    if ((!user.phone || !user.phone.trim()) && (!addressFormData.phone || !addressFormData.phone.trim())) {
      toast({ title: 'Phone number is required to complete your address details.' });
      return;
    }

    // Validate all address fields are filled
    const { street, city, state, country, zipCode } = addressFormData;
    if (!street || !street.trim()) {
      toast({ title: 'Street address is required' });
      return;
    }
    if (!city || !city.trim()) {
      toast({ title: 'City is required' });
      return;
    }
    if (!state || !state.trim()) {
      toast({ title: 'State is required' });
      return;
    }
    // Reject placeholder value
    if (state.trim() === '-Select-') {
      toast({ title: 'Please enter a valid state/province' });
      return;
    }
    if (!country || !country.trim()) {
      toast({ title: 'Country is required' });
      return;
    }
    if (!zipCode || !zipCode.trim()) {
      toast({ title: 'ZIP code is required' });
      return;
    }

    // Token expiry check
    const isExpired = checkTokenExpiry();
    if (isExpired) {
      toast({ title: 'Session expired. Please login again.' });
      setIsAddressModalOpen(false);
      logout();
      router.push('/auth');
      return;
    }

    if (!token) {
      toast({ title: 'Authentication required' });
      setIsAddressModalOpen(false);
      return;
    }

    try {
      setIsUpdating(true);

      // Combine country code with phone number
      const actualCountryCode = addressFormData.countryCode === 'custom' 
        ? (addressFormData.customCode || '+')
        : addressFormData.countryCode;
      
      const fullPhoneNumber = addressFormData.phone?.trim() 
        ? `${actualCountryCode}${addressFormData.phone.trim()}`
        : user.phone || '';

      const updateData = {
        name: user.name,
        phone: fullPhoneNumber,
        address: {
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          country: country.trim(),
          zipCode: zipCode.trim()
        }
      };

      const response = await fetch(`${BACKEND_URL}/api/users/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updateData)
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          toast({ title: 'Session expired. Please login again.' });
          logout();
          setIsAddressModalOpen(false);
          router.push('/auth');
          return;
        }
        throw new Error(data.message || 'Failed to update address');
      }

      if (data.success) {
        toast({ title: 'Address updated successfully!' });
        await getUserProfile();
        setIsAddressModalOpen(false);
        setActiveSection('profile');
      } else {
        throw new Error(data.message || 'Failed to update address');
      }
    } catch (error) {
      console.error('Update address error:', error);
      toast({ title: error.message || 'Failed to update address' });
    } finally {
      setIsUpdating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Not provided";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "Not provided";
    }
  };

  const getRoleDisplay = (roles) => {
    if (roles?.includes("admin")) return "Administrator";
    if (roles?.includes("user")) return "User";
    return "User";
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

  const getProductImage = (product) => {
    const p = product?.product || product;
    if (!p) return '/images/product1.png';
    if (p.selectedVariant && p.selectedVariant.images && p.selectedVariant.images.length > 0) {
      return p.selectedVariant.images[0];
    }

    if (p.variants && p.variants.length > 0) {
      const firstVariant = p.variants[0];
      if (firstVariant.images && firstVariant.images.length > 0) {
        return firstVariant.images[0];
      }
    }

    if (p.images && p.images.length > 0) {
      return p.images[0];
    }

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
    };
    return fallbackImages[product.category] || '/images/product1.png';
  };

  const getProductStock = (product) => {
    // If the wishlist item already includes a computed `stock` value from the server, prefer it
    if (typeof product?.stock === 'number') return product.stock;

    const p = product?.product || product;
    if (!p) return 0;
    if (p.variants && p.variants.length > 0) {
      return p.variants.reduce((total, variant) => total + (variant.stockQuantity || 0), 0);
    }
    return p.stockQuantity || 0;
  };

  const hasAvailableVariants = (product) => {
    // If the server provided a top-level stock value, use that to determine availability
    if (typeof product?.stock === 'number') return product.stock > 0;

    const p = product?.product || product;
    if (!p) return false;
    if (!p.variants || p.variants.length === 0) return (p.stockQuantity || 0) > 0;
    return p.variants.some(variant => variant.isAvailable !== false && (variant.stockQuantity || 0) > 0);
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
      case 'completed':
      case 'delivered':
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'processing':
      case 'shipped':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
      case 'payment-failed':
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatAddress = (address) => {
    if (!address) return "Not provided";

    if (typeof address === 'string') {
      return address;
    }

    if (typeof address === 'object') {
      const { street, city, state, country, zipCode } = address;
      const parts = [street, city, state, country, zipCode].filter(Boolean);
      return parts.length > 0 ? parts.join(', ') : "Not provided";
    }

    return "Not provided";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white text-gray-900 font-sans">
        <Header />
        <div className="pt-24">
          <Loader text="Loading profile..." />
        </div>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-white text-gray-900 font-sans">
        <Header />
        <div className="pt-24 flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <p className="text-gray-600">No user data found. Please login again.</p>
            <button
              onClick={() => router.push('/auth')}
              className="mt-4 bg-black text-white px-6 py-2 hover:bg-gray-800 transition-colors"
            >
              Go to Login
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <Header />

      {/* Profile Navigation Bar - Mobile & Desktop */}
      <div className="fixed top-[57px] left-0 w-full bg-white border-b border-gray-200 z-40">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <nav className="flex items-center gap-6 overflow-x-auto py-3">
            <button
              onClick={() => setActiveSection('profile')}
              className={`text-sm font-medium whitespace-nowrap transition-colors pb-2 border-b-2 ${
                activeSection === 'profile'
                  ? 'text-black border-black'
                  : 'text-gray-600 border-transparent hover:text-black'
              }`}
            >
              Profile
            </button>
            <button
              onClick={() => setActiveSection('orders')}
              className={`text-sm font-medium whitespace-nowrap transition-colors pb-2 border-b-2 ${
                activeSection === 'orders'
                  ? 'text-black border-black'
                  : 'text-gray-600 border-transparent hover:text-black'
              }`}
            >
              Orders {orders.length > 0 && `(${orders.length})`}
            </button>
            <button
              onClick={() => setActiveSection('wishlist')}
              className={`text-sm font-medium whitespace-nowrap transition-colors pb-2 border-b-2 ${
                activeSection === 'wishlist'
                  ? 'text-black border-black'
                  : 'text-gray-600 border-transparent hover:text-black'
              }`}
            >
              Wishlist {wishlistItems.length > 0 && `(${wishlistItems.length})`}
            </button>
            <button
              onClick={() => setActiveSection('address')}
              className={`text-sm font-medium whitespace-nowrap transition-colors pb-2 border-b-2 ${
                activeSection === 'address'
                  ? 'text-black border-black'
                  : 'text-gray-600 border-transparent hover:text-black'
              }`}
            >
              Address
            </button>
          </nav>
        </div>
      </div>

      <div className="pt-[110px] pb-16">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar - Desktop Only */}
            <div className="hidden lg:block lg:col-span-1">
              <div className="bg-white border border-gray-200 sticky top-24">
                <div className="space-y-2">
                  <button
                    onClick={() => setActiveSection('profile')}
                    className={`w-full flex items-center gap-3 p-3 transition-colors ${activeSection === 'profile'
                      ? 'bg-[#070707] text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <User className="w-4 h-4" />
                    <span className="font-medium">Profile</span>
                  </button>

                  <button
                    onClick={() => setActiveSection('orders')}
                    className={`w-full flex items-center gap-3 p-3 transition-colors ${activeSection === 'orders'
                      ? 'bg-[#070707] text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <Package className="w-4 h-4" />
                    <span>Orders {orders.length > 0 && `(${orders.length})`}</span>
                  </button>

                  <button
                    onClick={() => setActiveSection('wishlist')}
                    className={`w-full flex items-center gap-3 p-3 transition-colors ${activeSection === 'wishlist'
                      ? 'bg-[#070707] text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <Heart className="w-4 h-4" />
                    <span>Wishlist {wishlistItems.length > 0 && `(${wishlistItems.length})`}</span>
                  </button>

                  <button
                    onClick={() => setActiveSection('address')}
                    className={`w-full flex items-center gap-3 p-3 transition-colors ${activeSection === 'address'
                      ? 'bg-[#070707] text-white'
                      : 'text-gray-700 hover:bg-gray-50'
                      }`}
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Address</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {/* Profile Section */}
              {activeSection === 'profile' && (
                <>
                  <div className="space-y-4 md:space-y-6">
                    {/* Personal Information */}
                    <div className="bg-white border border-gray-200 p-4 md:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 md:mb-6">
                        <h3 className="text-lg md:text-xl font-semibold flex items-center gap-2 md:gap-3 mb-3 sm:mb-0">
                          <User className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                          Personal Information
                        </h3>
                        <button
                          onClick={() => {
                            const { countryCode, phone } = parsePhoneNumber(user?.phone);
                            setEditProfileFormData({
                              name: user?.name || '',
                              phone: phone,
                              countryCode: countryCode,
                              dateOfBirth: user?.dateOfBirth || ''
                            });
                            setIsEditProfileModalOpen(true);
                          }}
                          className="border border-gray-300 px-3 py-2 md:px-4 text-xs md:text-sm hover:bg-gray-50 transition-colors flex items-center gap-2 justify-center w-full sm:w-auto"
                        >
                          <Edit className="w-3 h-3 md:w-4 md:h-4" />
                          Edit Profile
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                        <div>
                          <label className="text-xs md:text-sm text-gray-500 block mb-1 md:mb-2">Full Name</label>
                          <p className="text-sm md:text-base text-gray-900 font-medium break-words">{user.name}</p>
                        </div>

                        <div>
                          <label className="text-xs md:text-sm text-gray-500 block mb-1 md:mb-2">Email Address</label>
                          <p className="text-sm md:text-base text-gray-900 font-medium break-all">{user.email}</p>
                        </div>

                        <div>
                          <label className="text-xs md:text-sm text-gray-500 block mb-1 md:mb-2">Phone Number</label>
                          <p className="text-sm md:text-base text-gray-900 font-medium">{formatPhoneNumber(user.phone)}</p>
                        </div>

                        <div>
                          <label className="text-xs md:text-sm text-gray-500 block mb-1 md:mb-2">Date of Birth</label>
                          <p className="text-sm md:text-base text-gray-900 font-medium">{formatDate(user.dateOfBirth)}</p>
                        </div>

                        <div>
                          <label className="text-xs md:text-sm text-gray-500 block mb-1 md:mb-2">Member Since</label>
                          <p className="text-sm md:text-base text-gray-900 font-medium">{formatDate(user.createdAt)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="bg-white border border-gray-200 p-4 md:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 md:mb-6">
                        <h3 className="text-lg md:text-xl font-semibold mb-3 sm:mb-0">Shipping Address</h3>
                        <button
                          onClick={() => setActiveSection('address')}
                          className="border border-gray-300 px-3 py-2 md:px-4 text-xs md:text-sm hover:bg-gray-50 transition-colors flex items-center gap-2 justify-center w-full sm:w-auto"
                        >
                          <Edit className="w-3 h-3 md:w-4 md:h-4" />
                          Change Address
                        </button>
                      </div>

                      <div className="border border-gray-200 bg-white p-3 md:p-4">
                        <div className="flex items-start gap-3 md:gap-4">
                          <div className={`${address && Object.values(address).some(v => v) ? 'bg-[#070707]' : 'bg-gray-100'} w-10 h-10 md:w-12 md:h-12 flex items-center justify-center flex-shrink-0`}>
                            <MapPin className={`w-5 h-5 md:w-6 md:h-6 ${address && Object.values(address).some(v => v) ? 'text-[#b9965d]' : 'text-gray-600'}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2">
                              <p className="font-semibold text-sm md:text-base text-gray-900">Primary Address</p>
                              {address && Object.values(address).some(v => v) && (
                                <span className="bg-black text-white text-xs px-2 py-1 md:px-3 mt-1 sm:mt-0 w-fit">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="text-gray-600 text-xs md:text-sm leading-relaxed whitespace-pre-line break-words">
                              {formatAddress(address)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Security & Privacy */}
                    {/* <div className="bg-white border border-gray-200 p-6">
                      <h3 className="text-xl font-semibold mb-6 flex items-center gap-3">
                        <Shield className="w-5 h-5 text-gray-600" />
                        Security & Privacy
                      </h3>

                      <div className="space-y-4">
                        {[
                          {
                            icon: Lock,
                            title: "Change Password",
                            description: "Update your account password",
                          },
                          {
                            icon: Shield,
                            title: "Two-Factor Authentication",
                            description: "Add an extra layer of security",
                          },
                          {
                            icon: Mail,
                            title: "Privacy Settings",
                            description: "Control your data and visibility",
                          }
                        ].map((item, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between p-4 border border-gray-200 hover:bg-gray-50 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 bg-gray-100 flex items-center justify-center">
                                <item.icon className="w-5 h-5 text-gray-600" />
                              </div>
                              <div>
                                <p className="font-medium text-gray-900">{item.title}</p>
                                <p className="text-sm text-gray-500">{item.description}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-5 h-5 text-gray-400" />
                          </div>
                        ))}
                      </div>
                    </div> */}

                    {/* Account Actions */}
                    <div className="bg-white border border-gray-200 p-4 md:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                        <div className="mb-3 sm:mb-0">
                          <h4 className="font-semibold text-base md:text-lg mb-1">Account Actions</h4>
                          <p className="text-gray-600 text-xs md:text-sm">Manage your account status</p>
                        </div>
                        <button
                          onClick={handleLogout}
                          className="flex items-center justify-center gap-2 md:gap-3 px-4 py-2.5 md:px-6 md:py-3 border border-red-200 text-red-600 hover:bg-red-50 transition-colors w-full sm:w-auto text-sm md:text-base"
                        >
                          <LogOut className="w-4 h-4" />
                          Logout
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Orders Section */}
              {activeSection === 'orders' && (
                <div className="space-y-4 md:space-y-6">
                  <div className="bg-white border border-gray-200 p-4 md:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 md:mb-6">
                      <div>
                        <h3 className="text-lg md:text-xl font-semibold flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
                          <Package className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                          My Orders
                        </h3>
                        <p className="text-xs md:text-sm text-gray-600">
                          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
                        </p>
                      </div>
                    </div>

                    {isOrdersLoading ? (
                      <Loader text="Loading orders..." />
                    ) : orders.length === 0 ? (
                      <div className="text-center py-8 md:py-12">
                        <Package className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mx-auto mb-3 md:mb-4" />
                        <h4 className="text-base md:text-lg font-semibold mb-2">No orders yet</h4>
                        <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6">Start shopping to see your orders here!</p>
                        <Link href="/shop">
                          <button className="bg-black text-white px-5 py-2.5 md:px-6 md:py-3 hover:bg-gray-800 transition-colors text-sm md:text-base">
                            Start Shopping
                          </button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3 md:space-y-4">
                        {orders.map((order) => (
                          <div 
                            key={order._id} 
                            className="border border-gray-200 p-3 md:p-4 hover:shadow-md transition-shadow cursor-pointer hover:border-gray-400"
                            onClick={() => {
                              console.log('📦 Order data:', order);
                              console.log('📦 Shipping address in order:', order.shippingAddress || order.shipping_address || order.deliveryAddress || order.address);
                              setSelectedOrder(order);
                              setIsOrderDetailModalOpen(true);
                            }}
                          >
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-3 md:mb-4">
                              <div className="mb-2 md:mb-0">
                                <p className="font-semibold text-sm md:text-base text-gray-900">Order #{order.orderNumber || order._id.slice(-8)}</p>
                                <p className="text-xs md:text-sm text-gray-500">Placed on {formatDate(order.createdAt)}</p>
                              </div>
                              <div className="self-start md:self-auto flex items-center gap-2">
                                <span className={`text-xs px-2 py-1 md:px-3 rounded-full font-medium ${getStatusColor(order.status)}`}>
                                  {order.status}
                                </span>
                                <ChevronRight className="w-4 h-4 text-gray-400" />
                              </div>
                            </div>
                            <div className="flex justify-between items-center">
                              <p className="text-xs md:text-sm text-gray-600">{order.items?.length || 0} items</p>
                              <p className="font-semibold text-sm md:text-base text-gray-900">${order.totals?.total || order.totalAmount || 0}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Wishlist Section */}
              {activeSection === 'wishlist' && (
                <div className="space-y-4 md:space-y-6">
                  <div className="bg-white border border-gray-200 p-4 md:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 md:mb-6">
                      <div>
                        <h3 className="text-lg md:text-xl font-semibold flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
                          <Heart className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                          My Wishlist
                        </h3>
                        <p className="text-xs md:text-sm text-gray-600">
                          {wishlistItems.length} {wishlistItems.length === 1 ? 'item' : 'items'} saved
                        </p>
                      </div>

                      {wishlistItems.length > 0 && (
                        <button
                          onClick={handleClearWishlist}
                          className="flex items-center justify-center gap-2 text-red-600 hover:text-red-700 text-xs md:text-sm mt-3 sm:mt-0 w-full sm:w-auto px-3 py-2 border border-red-200 sm:border-0"
                        >
                          <Trash2 className="w-3 h-3 md:w-4 md:h-4" />
                          Clear All
                        </button>
                      )}
                    </div>

                    {wishlistItems.length === 0 ? (
                      <div className="text-center py-8 md:py-12">
                        <Heart className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mx-auto mb-3 md:mb-4" />
                        <h4 className="text-base md:text-lg font-semibold mb-2">Your wishlist is empty</h4>
                        <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6">Start adding products you love to your wishlist!</p>
                        <Link href="/shop">
                          <button className="bg-black text-white px-5 py-2.5 md:px-6 md:py-3 hover:bg-gray-800 transition-colors text-sm md:text-base">
                            Start Shopping
                          </button>
                        </Link>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
                        {wishlistItems.map((item) => {
                          console.log('Rendering wishlist item:', item);
                          const isInCart = isProductInCart(item._id);
                          const cartQuantity = getCartItemByProductId(item._id)?.quantity || 0;
                          const stockQuantity = item.stock ?? getProductStock(item);
                          const isAvailable = hasAvailableVariants(item);

                          return (
                            <div key={item.wishlistItemId || item._id} className="bg-white border border-gray-200 overflow-hidden group hover:shadow-md transition-shadow">
                              <Link
                                href={`/shop/${getSlugFromCategory(item.category)}/${item._id}`}
                                className="block"
                              >
                                <div className="relative w-full h-32 md:h-48 bg-gray-100 overflow-hidden">
                                  <Image
                                    src={getProductImage(item)}
                                    alt={item.title}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                                    unoptimized
                                  />

                                  <button
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      handleRemoveFromWishlist(item._id, item.selectedVariant?._id);
                                    }}
                                    className="absolute top-1 right-1 md:top-2 md:right-2 bg-white/90 hover:bg-white p-1 md:p-1.5 transition-colors"
                                    aria-label="Remove from wishlist"
                                  >
                                    <Trash2 className="w-3 h-3 md:w-4 md:h-4 text-red-500" />
                                  </button>

                                  {isInCart && (
                                    <div className="absolute top-1 left-1 md:top-2 md:left-2 text-xs bg-green-600 text-white px-1.5 py-0.5 md:px-2 md:py-1 flex items-center gap-1">
                                      <Check className="w-2 h-2 md:w-3 md:h-3" />
                                      <span className="hidden md:inline">In Cart ({cartQuantity})</span>
                                    </div>
                                  )}

                                  {item.bestseller && (
                                    <div className="absolute left-1 bottom-1 md:left-2 md:bottom-2 text-xs bg-[#b9965d] text-white px-1.5 py-0.5 md:px-2 md:py-1">
                                      Best Seller
                                    </div>
                                  )}
                                </div>
                              </Link>

                              <div className="p-2 md:p-4">
                                <Link
                                  href={`/shop/${getSlugFromCategory(item.category)}/${item._id}`}
                                  className="block"
                                >
                                  <p className="text-xs md:text-sm text-gray-500 mb-1">{item.category}</p>
                                  <h4 className="font-medium text-xs md:text-sm text-gray-900 mb-1 md:mb-2 hover:text-gray-700 transition-colors line-clamp-2">
                                    {item.title}
                                  </h4>
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm md:text-lg font-semibold text-gray-900">
                                      ${item.price?.toLocaleString()}
                                    </span>
                                  </div>
                                </Link>

                                <div className="mt-2 md:mt-4 flex gap-1 md:gap-2">
                                  {isInCart ? (
                                    <button
                                      disabled
                                      className="flex-1 bg-green-600 text-white py-1.5 md:py-2 text-xs md:text-sm flex items-center justify-center gap-1 md:gap-2 cursor-default"
                                    >
                                      <Check className="w-3 h-3 md:w-4 md:h-4" />
                                      <span className="hidden md:inline">Added to Cart ({cartQuantity})</span>
                                      <span className="md:hidden">Added</span>
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => handleAddToCartFromWishlist(item)}
                                      disabled={addingToCart[item._id] || !isAvailable || stockQuantity === 0}
                                      className="flex-1 bg-black text-white py-1.5 md:py-2 text-xs md:text-sm hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-1 md:gap-2"
                                    >
                                      <ShoppingCart className="w-3 h-3 md:w-4 md:h-4" />
                                      <span className="hidden md:inline">
                                        {addingToCart[item._id]
                                          ? 'Adding...'
                                          : !isAvailable
                                            ? 'No Variants'
                                            : stockQuantity > 0
                                              ? 'Add to Cart'
                                              : 'Out of Stock'
                                        }
                                      </span>
                                      <span className="md:hidden">
                                        {addingToCart[item._id]
                                          ? 'Adding...'
                                          : !isAvailable
                                            ? 'No Variants'
                                            : stockQuantity > 0
                                              ? 'Add'
                                              : 'Out'
                                        }
                                      </span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Address Section */}
              {activeSection === 'address' && (
                <div className="space-y-4 md:space-y-6">
                  <div className="bg-white border border-gray-200 p-4 md:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 md:mb-6">
                      <div>
                        <h3 className="text-lg md:text-xl font-semibold flex items-center gap-2 md:gap-3 mb-1 md:mb-2">
                          <MapPin className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
                          My Address
                        </h3>
                        <p className="text-xs md:text-sm text-gray-600">Manage your shipping address</p>
                      </div>
                    </div>

                    {address && Object.values(address).some(v => v) ? (
                      <div className="space-y-3 md:space-y-4">
                        <div className="border border-gray-200 p-3 md:p-4 flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                          <div className="flex items-start gap-3 md:gap-4 flex-1">
                            <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <MapPin className="w-5 h-5 md:w-6 md:h-6 text-gray-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-sm md:text-base text-gray-900 mb-1 md:mb-2">Primary Address</p>
                              <p className="text-gray-600 text-xs md:text-sm leading-relaxed whitespace-pre-line break-words">{formatAddress(address)}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 w-full md:w-auto">
                            <button
                              onClick={() => setIsAddressModalOpen(true)}
                              className="border border-gray-300 px-3 py-2 md:px-4 text-xs md:text-sm hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 flex-1 md:flex-initial"
                            >
                              <Edit className="w-3 h-3 md:w-4 md:h-4" />
                              Edit Address
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 md:py-12">
                        <MapPin className="w-12 h-12 md:w-16 md:h-16 text-gray-300 mx-auto mb-3 md:mb-4" />
                        <h4 className="text-base md:text-lg font-semibold mb-2">No address saved</h4>
                        <p className="text-sm md:text-base text-gray-600 mb-4 md:mb-6">Add a shipping address to make checkout faster.</p>
                        <button
                          onClick={() => setIsAddressModalOpen(true)}
                          className="bg-black text-white px-5 py-2.5 md:px-6 md:py-3 hover:bg-gray-800 transition-colors text-sm md:text-base"
                        >
                          Add Address
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsEditProfileModalOpen(false)}
          />
          <div className="relative bg-white w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold">Edit Profile</h2>
              <button
                onClick={() => setIsEditProfileModalOpen(false)}
                className="text-gray-500 hover:text-gray-700"
                disabled={isUpdating}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={editProfileFormData.name}
                  onChange={(e) => setEditProfileFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full border border-gray-300 px-3 py-2 focus:outline-none focus:border-gray-900"
                  required
                  disabled={isUpdating}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number
                </label>
                <div className="flex gap-2 relative">
                  {editProfileFormData.showCodeSearch ? (
                    <div className="relative flex-shrink-0">
                      <input
                        type="text"
                        placeholder="Search..."
                        value={editProfileFormData.codeSearchQuery}
                        onChange={(e) => {
                          const query = e.target.value;
                          setEditProfileFormData(prev => ({ ...prev, codeSearchQuery: query }));
                        }}
                        onBlur={() => {
                          // Delay to allow click on dropdown items
                          setTimeout(() => {
                            if (!editProfileFormData.countryCode || editProfileFormData.countryCode === 'custom') {
                              setEditProfileFormData(prev => ({ 
                                ...prev, 
                                showCodeSearch: false, 
                                countryCode: '+1',
                                codeSearchQuery: ''
                              }));
                            } else {
                              setEditProfileFormData(prev => ({ 
                                ...prev, 
                                showCodeSearch: false,
                                codeSearchQuery: ''
                              }));
                            }
                          }, 200);
                        }}
                        className="w-32 border border-gray-300 px-2 py-2 focus:outline-none focus:border-gray-900 text-sm"
                        autoFocus
                        disabled={isUpdating}
                      />
                      {editProfileFormData.codeSearchQuery && (
                        <div className="absolute top-full left-0 mt-1 w-48 max-h-60 overflow-y-auto bg-white border border-gray-300 shadow-lg z-50">
                          {[
                            { code: '+93', flag: '🇦🇫', name: 'Afghanistan' },
                            { code: '+355', flag: '🇦🇱', name: 'Albania' },
                            { code: '+213', flag: '🇩🇿', name: 'Algeria' },
                            { code: '+376', flag: '🇦🇩', name: 'Andorra' },
                            { code: '+244', flag: '🇦🇴', name: 'Angola' },
                            { code: '+54', flag: '🇦🇷', name: 'Argentina' },
                            { code: '+374', flag: '🇦🇲', name: 'Armenia' },
                            { code: '+61', flag: '🇦🇺', name: 'Australia' },
                            { code: '+43', flag: '🇦🇹', name: 'Austria' },
                            { code: '+994', flag: '🇦🇿', name: 'Azerbaijan' },
                            { code: '+973', flag: '🇧🇭', name: 'Bahrain' },
                            { code: '+880', flag: '🇧🇩', name: 'Bangladesh' },
                            { code: '+375', flag: '🇧🇾', name: 'Belarus' },
                            { code: '+32', flag: '🇧🇪', name: 'Belgium' },
                            { code: '+501', flag: '🇧🇿', name: 'Belize' },
                            { code: '+229', flag: '🇧🇯', name: 'Benin' },
                            { code: '+975', flag: '🇧🇹', name: 'Bhutan' },
                            { code: '+591', flag: '🇧🇴', name: 'Bolivia' },
                            { code: '+387', flag: '🇧🇦', name: 'Bosnia' },
                            { code: '+267', flag: '🇧🇼', name: 'Botswana' },
                            { code: '+55', flag: '🇧🇷', name: 'Brazil' },
                            { code: '+673', flag: '🇧🇳', name: 'Brunei' },
                            { code: '+359', flag: '🇧🇬', name: 'Bulgaria' },
                            { code: '+226', flag: '🇧🇫', name: 'Burkina Faso' },
                            { code: '+257', flag: '🇧🇮', name: 'Burundi' },
                            { code: '+855', flag: '🇰🇭', name: 'Cambodia' },
                            { code: '+237', flag: '🇨🇲', name: 'Cameroon' },
                            { code: '+1', flag: '🇨🇦', name: 'Canada' },
                            { code: '+56', flag: '🇨🇱', name: 'Chile' },
                            { code: '+86', flag: '🇨🇳', name: 'China' },
                            { code: '+57', flag: '🇨🇴', name: 'Colombia' },
                            { code: '+506', flag: '🇨🇷', name: 'Costa Rica' },
                            { code: '+385', flag: '🇭🇷', name: 'Croatia' },
                            { code: '+53', flag: '🇨🇺', name: 'Cuba' },
                            { code: '+357', flag: '🇨🇾', name: 'Cyprus' },
                            { code: '+420', flag: '🇨🇿', name: 'Czech Republic' },
                            { code: '+45', flag: '🇩🇰', name: 'Denmark' },
                            { code: '+253', flag: '🇩🇯', name: 'Djibouti' },
                            { code: '+593', flag: '🇪🇨', name: 'Ecuador' },
                            { code: '+20', flag: '🇪🇬', name: 'Egypt' },
                            { code: '+503', flag: '🇸🇻', name: 'El Salvador' },
                            { code: '+372', flag: '🇪🇪', name: 'Estonia' },
                            { code: '+251', flag: '🇪🇹', name: 'Ethiopia' },
                            { code: '+679', flag: '🇫🇯', name: 'Fiji' },
                            { code: '+358', flag: '🇫🇮', name: 'Finland' },
                            { code: '+33', flag: '🇫🇷', name: 'France' },
                            { code: '+995', flag: '🇬🇪', name: 'Georgia' },
                            { code: '+49', flag: '🇩🇪', name: 'Germany' },
                            { code: '+233', flag: '🇬🇭', name: 'Ghana' },
                            { code: '+30', flag: '🇬🇷', name: 'Greece' },
                            { code: '+502', flag: '🇬🇹', name: 'Guatemala' },
                            { code: '+224', flag: '🇬🇳', name: 'Guinea' },
                            { code: '+509', flag: '🇭🇹', name: 'Haiti' },
                            { code: '+504', flag: '🇭🇳', name: 'Honduras' },
                            { code: '+852', flag: '🇭🇰', name: 'Hong Kong' },
                            { code: '+36', flag: '🇭🇺', name: 'Hungary' },
                            { code: '+354', flag: '🇮🇸', name: 'Iceland' },
                            { code: '+91', flag: '🇮🇳', name: 'India' },
                            { code: '+62', flag: '🇮🇩', name: 'Indonesia' },
                            { code: '+98', flag: '🇮🇷', name: 'Iran' },
                            { code: '+964', flag: '🇮🇶', name: 'Iraq' },
                            { code: '+353', flag: '🇮🇪', name: 'Ireland' },
                            { code: '+972', flag: '🇮🇱', name: 'Israel' },
                            { code: '+39', flag: '🇮🇹', name: 'Italy' },
                            { code: '+81', flag: '🇯🇵', name: 'Japan' },
                            { code: '+962', flag: '🇯🇴', name: 'Jordan' },
                            { code: '+7', flag: '🇰🇿', name: 'Kazakhstan' },
                            { code: '+254', flag: '🇰🇪', name: 'Kenya' },
                            { code: '+965', flag: '🇰🇼', name: 'Kuwait' },
                            { code: '+996', flag: '🇰🇬', name: 'Kyrgyzstan' },
                            { code: '+856', flag: '🇱🇦', name: 'Laos' },
                            { code: '+371', flag: '🇱🇻', name: 'Latvia' },
                            { code: '+961', flag: '🇱🇧', name: 'Lebanon' },
                            { code: '+231', flag: '🇱🇷', name: 'Liberia' },
                            { code: '+218', flag: '🇱🇾', name: 'Libya' },
                            { code: '+370', flag: '🇱🇹', name: 'Lithuania' },
                            { code: '+352', flag: '🇱🇺', name: 'Luxembourg' },
                            { code: '+60', flag: '🇲🇾', name: 'Malaysia' },
                            { code: '+960', flag: '🇲🇻', name: 'Maldives' },
                            { code: '+356', flag: '🇲🇹', name: 'Malta' },
                            { code: '+52', flag: '🇲🇽', name: 'Mexico' },
                            { code: '+373', flag: '🇲🇩', name: 'Moldova' },
                            { code: '+377', flag: '🇲🇨', name: 'Monaco' },
                            { code: '+976', flag: '🇲🇳', name: 'Mongolia' },
                            { code: '+382', flag: '🇲🇪', name: 'Montenegro' },
                            { code: '+212', flag: '🇲🇦', name: 'Morocco' },
                            { code: '+258', flag: '🇲🇿', name: 'Mozambique' },
                            { code: '+95', flag: '🇲🇲', name: 'Myanmar' },
                            { code: '+264', flag: '🇳🇦', name: 'Namibia' },
                            { code: '+977', flag: '🇳🇵', name: 'Nepal' },
                            { code: '+31', flag: '🇳🇱', name: 'Netherlands' },
                            { code: '+64', flag: '🇳🇿', name: 'New Zealand' },
                            { code: '+505', flag: '🇳🇮', name: 'Nicaragua' },
                            { code: '+227', flag: '🇳🇪', name: 'Niger' },
                            { code: '+234', flag: '🇳🇬', name: 'Nigeria' },
                            { code: '+850', flag: '🇰🇵', name: 'North Korea' },
                            { code: '+389', flag: '🇲🇰', name: 'North Macedonia' },
                            { code: '+47', flag: '🇳🇴', name: 'Norway' },
                            { code: '+968', flag: '🇴🇲', name: 'Oman' },
                            { code: '+92', flag: '🇵🇰', name: 'Pakistan' },
                            { code: '+970', flag: '🇵🇸', name: 'Palestine' },
                            { code: '+507', flag: '🇵🇦', name: 'Panama' },
                            { code: '+595', flag: '🇵🇾', name: 'Paraguay' },
                            { code: '+51', flag: '🇵🇪', name: 'Peru' },
                            { code: '+63', flag: '🇵🇭', name: 'Philippines' },
                            { code: '+48', flag: '🇵🇱', name: 'Poland' },
                            { code: '+351', flag: '🇵🇹', name: 'Portugal' },
                            { code: '+974', flag: '🇶🇦', name: 'Qatar' },
                            { code: '+40', flag: '🇷🇴', name: 'Romania' },
                            { code: '+7', flag: '🇷🇺', name: 'Russia' },
                            { code: '+250', flag: '🇷🇼', name: 'Rwanda' },
                            { code: '+966', flag: '🇸🇦', name: 'Saudi Arabia' },
                            { code: '+221', flag: '🇸🇳', name: 'Senegal' },
                            { code: '+381', flag: '🇷🇸', name: 'Serbia' },
                            { code: '+65', flag: '🇸🇬', name: 'Singapore' },
                            { code: '+421', flag: '🇸🇰', name: 'Slovakia' },
                            { code: '+386', flag: '🇸🇮', name: 'Slovenia' },
                            { code: '+27', flag: '🇿🇦', name: 'South Africa' },
                            { code: '+82', flag: '🇰🇷', name: 'South Korea' },
                            { code: '+211', flag: '🇸🇸', name: 'South Sudan' },
                            { code: '+34', flag: '🇪🇸', name: 'Spain' },
                            { code: '+94', flag: '🇱🇰', name: 'Sri Lanka' },
                            { code: '+249', flag: '🇸🇩', name: 'Sudan' },
                            { code: '+46', flag: '🇸🇪', name: 'Sweden' },
                            { code: '+41', flag: '🇨🇭', name: 'Switzerland' },
                            { code: '+963', flag: '🇸🇾', name: 'Syria' },
                            { code: '+886', flag: '🇹🇼', name: 'Taiwan' },
                            { code: '+992', flag: '🇹🇯', name: 'Tajikistan' },
                            { code: '+255', flag: '🇹🇿', name: 'Tanzania' },
                            { code: '+66', flag: '🇹🇭', name: 'Thailand' },
                            { code: '+228', flag: '🇹🇬', name: 'Togo' },
                            { code: '+216', flag: '🇹🇳', name: 'Tunisia' },
                            { code: '+90', flag: '🇹🇷', name: 'Turkey' },
                            { code: '+993', flag: '🇹🇲', name: 'Turkmenistan' },
                            { code: '+256', flag: '🇺🇬', name: 'Uganda' },
                            { code: '+380', flag: '🇺🇦', name: 'Ukraine' },
                            { code: '+971', flag: '🇦🇪', name: 'UAE' },
                            { code: '+44', flag: '🇬🇧', name: 'UK' },
                            { code: '+1', flag: '🇺🇸', name: 'USA' },
                            { code: '+598', flag: '🇺🇾', name: 'Uruguay' },
                            { code: '+998', flag: '🇺🇿', name: 'Uzbekistan' },
                            { code: '+58', flag: '🇻🇪', name: 'Venezuela' },
                            { code: '+84', flag: '🇻🇳', name: 'Vietnam' },
                            { code: '+967', flag: '🇾🇪', name: 'Yemen' },
                            { code: '+260', flag: '🇿🇲', name: 'Zambia' },
                            { code: '+263', flag: '🇿🇼', name: 'Zimbabwe' }
                          ]
                            .filter(item => {
                              const searchQuery = editProfileFormData.codeSearchQuery.toLowerCase().trim();
                              const codeWithoutPlus = item.code.replace('+', '');
                              const nameMatch = item.name.toLowerCase().includes(searchQuery);
                              const codeMatch = item.code.includes(searchQuery) || codeWithoutPlus.includes(searchQuery);
                              return nameMatch || codeMatch;
                            })
                            .slice(0, 10)
                            .map((item) => (
                              <button
                                key={item.code}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setEditProfileFormData(prev => ({ 
                                    ...prev, 
                                    countryCode: item.code,
                                    showCodeSearch: false,
                                    codeSearchQuery: ''
                                  }));
                                }}
                                className="w-full px-3 py-2 text-left hover:bg-gray-100 flex items-center gap-2 text-sm"
                              >
                                <span>{item.flag}</span>
                                <span className="font-medium">{item.code}</span>
                                <span className="text-gray-500 text-xs">{item.name}</span>
                              </button>
                            ))
                          }
                          {(() => {
                            const searchQuery = editProfileFormData.codeSearchQuery.toLowerCase().trim();
                            const hasResults = [
                              { code: '+93', name: 'Afghanistan' }, { code: '+91', name: 'India' }
                            ].some(item => {
                              const codeWithoutPlus = item.code.replace('+', '');
                              return item.name.toLowerCase().includes(searchQuery) || 
                                     item.code.includes(searchQuery) || 
                                     codeWithoutPlus.includes(searchQuery);
                            });
                            return !hasResults && searchQuery ? (
                              <div className="px-3 py-2 text-sm text-gray-500">No matches found</div>
                            ) : null;
                          })()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditProfileFormData(prev => ({ ...prev, showCodeSearch: true }))}
                      className="border border-gray-300 px-2 py-2 focus:outline-none focus:border-gray-900 bg-white text-xs sm:text-sm w-auto hover:bg-gray-50 font-medium"
                      disabled={isUpdating}
                    >
                      {editProfileFormData.countryCode} ▼
                    </button>
                  )}
                  <input
                    type="tel"
                    name="phone"
                    value={editProfileFormData.phone}
                    onChange={(e) => setEditProfileFormData(prev => ({ ...prev, phone: e.target.value.replace(/[^0-9]/g, '') }))}
                    className="flex-1 border border-gray-300 px-2 sm:px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                    placeholder="1234567890"
                    disabled={isUpdating}
                  />
                </div>
                {editProfileFormData.phone && (
                  <div className="mt-1 space-y-1">
                    <p className="text-xs text-gray-500">
                      Full number: {editProfileFormData.countryCode} {editProfileFormData.phone}
                    </p>
                    {(() => {
                      const validation = validatePhoneLength(editProfileFormData.phone, editProfileFormData.countryCode);
                      return (
                        <p className={`text-xs font-medium ${validation.valid ? 'text-green-600' : 'text-red-600'}`}>
                          {validation.message}
                        </p>
                      );
                    })()}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                  Date of Birth
                </label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={editProfileFormData.dateOfBirth}
                  onChange={(e) => setEditProfileFormData(prev => ({ ...prev, dateOfBirth: e.target.value }))}
                  className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                  disabled={isUpdating}
                />
              </div>

              <div className="flex gap-2 sm:gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  disabled={isUpdating}
                  className="flex-1 border border-gray-300 px-3 sm:px-4 py-2 text-sm sm:text-base hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 bg-black text-white px-3 sm:px-4 py-2 text-sm sm:text-base hover:bg-gray-800 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isUpdating ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-b-2 border-white"></div>
                      Updating...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Address Modal */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-none sm:rounded-lg shadow-2xl">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b">
              <h2 className="text-lg sm:text-xl font-semibold">Shipping Address</h2>
              <button
                onClick={() => {
                  setIsAddressModalOpen(false);
                  setActiveSection('profile');
                }}
                className="text-gray-500 hover:text-gray-700"
                disabled={isUpdating}
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            <form onSubmit={handleUpdateAddress} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    Street Address
                  </label>
                  <input
                    type="text"
                    name="street"
                    value={addressFormData.street}
                    onChange={(e) => setAddressFormData(prev => ({ ...prev, street: e.target.value }))}
                    className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                    disabled={isUpdating}
                    required
                  />
                </div>

                  <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    Phone Number
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={addressFormData.countryCode === 'custom' ? 'custom' : addressFormData.countryCode}
                      onChange={(e) => {
                        if (e.target.value === 'custom') {
                          setAddressFormData(prev => ({ ...prev, countryCode: 'custom' }));
                        } else {
                          setAddressFormData(prev => ({ ...prev, countryCode: e.target.value }));
                        }
                      }}
                      className="border border-gray-300 px-1 sm:px-2 py-2 focus:outline-none focus:border-gray-900 bg-white text-xs sm:text-sm min-w-[140px]"
                      disabled={isUpdating}
                    >
                      <option value="custom">Custom Code</option>
                      <option value="+93">🇦🇫 +93 Afghanistan</option>
                        <option value="+355">🇦🇱 +355</option>
                        <option value="+213">🇩🇿 +213</option>
                        <option value="+376">🇦🇩 +376</option>
                        <option value="+244">🇦🇴 +244</option>
                        <option value="+54">🇦🇷 +54</option>
                        <option value="+374">🇦🇲 +374</option>
                        <option value="+61">🇦🇺 +61</option>
                        <option value="+43">🇦🇹 +43</option>
                        <option value="+994">🇦🇿 +994</option>
                        <option value="+973">🇧🇭 +973</option>
                        <option value="+880">🇧🇩 +880</option>
                        <option value="+375">🇧🇾 +375</option>
                        <option value="+32">🇧🇪 +32</option>
                        <option value="+501">🇧🇿 +501</option>
                        <option value="+229">🇧🇯 +229</option>
                        <option value="+975">🇧🇹 +975</option>
                        <option value="+591">🇧🇴 +591</option>
                        <option value="+387">🇧🇦 +387</option>
                        <option value="+267">🇧🇼 +267</option>
                        <option value="+55">🇧🇷 +55</option>
                        <option value="+673">🇧🇳 +673</option>
                        <option value="+359">🇧🇬 +359</option>
                        <option value="+226">🇧🇫 +226</option>
                        <option value="+257">🇧🇮 +257</option>
                        <option value="+855">🇰🇭 +855</option>
                        <option value="+237">🇨🇲 +237</option>
                        <option value="+1">🇨🇦 +1</option>
                        <option value="+56">🇨🇱 +56</option>
                        <option value="+86">🇨🇳 +86</option>
                        <option value="+57">🇨🇴 +57</option>
                        <option value="+506">🇨🇷 +506</option>
                        <option value="+385">🇭🇷 +385</option>
                        <option value="+53">🇨🇺 +53</option>
                        <option value="+357">🇨🇾 +357</option>
                        <option value="+420">🇨🇿 +420</option>
                        <option value="+45">🇩🇰 +45</option>
                        <option value="+253">🇩🇯 +253</option>
                        <option value="+593">🇪🇨 +593</option>
                        <option value="+20">🇪🇬 +20</option>
                        <option value="+503">🇸🇻 +503</option>
                        <option value="+372">🇪🇪 +372</option>
                        <option value="+251">🇪🇹 +251</option>
                        <option value="+679">🇫🇯 +679</option>
                        <option value="+358">🇫🇮 +358</option>
                        <option value="+33">🇫🇷 +33</option>
                        <option value="+995">🇬🇪 +995</option>
                        <option value="+49">🇩🇪 +49</option>
                        <option value="+233">🇬🇭 +233</option>
                        <option value="+30">🇬🇷 +30</option>
                        <option value="+502">🇬🇹 +502</option>
                        <option value="+224">🇬🇳 +224</option>
                        <option value="+509">🇭🇹 +509</option>
                        <option value="+504">🇭🇳 +504</option>
                        <option value="+852">🇭🇰 +852</option>
                        <option value="+36">🇭🇺 +36</option>
                        <option value="+354">🇮🇸 +354</option>
                        <option value="+91">🇮🇳 +91</option>
                        <option value="+62">🇮🇩 +62</option>
                        <option value="+98">🇮🇷 +98</option>
                        <option value="+964">🇮🇶 +964</option>
                        <option value="+353">🇮🇪 +353</option>
                        <option value="+972">🇮🇱 +972</option>
                        <option value="+39">🇮🇹 +39</option>
                        <option value="+81">🇯🇵 +81</option>
                        <option value="+962">🇯🇴 +962</option>
                        <option value="+7">🇰🇿 +7</option>
                        <option value="+254">🇰🇪 +254</option>
                        <option value="+965">🇰🇼 +965</option>
                        <option value="+996">🇰🇬 +996</option>
                        <option value="+856">🇱🇦 +856</option>
                        <option value="+371">🇱🇻 +371</option>
                        <option value="+961">🇱🇧 +961</option>
                        <option value="+231">🇱🇷 +231</option>
                        <option value="+218">🇱🇾 +218</option>
                        <option value="+370">🇱🇹 +370</option>
                        <option value="+352">🇱🇺 +352</option>
                        <option value="+60">🇲🇾 +60</option>
                        <option value="+960">🇲🇻 +960</option>
                        <option value="+356">🇲🇹 +356</option>
                        <option value="+52">🇲🇽 +52</option>
                        <option value="+373">🇲🇩 +373</option>
                        <option value="+377">🇲🇨 +377</option>
                        <option value="+976">🇲🇳 +976</option>
                        <option value="+382">🇲🇪 +382</option>
                        <option value="+212">🇲🇦 +212</option>
                        <option value="+258">🇲🇿 +258</option>
                        <option value="+95">🇲🇲 +95</option>
                        <option value="+264">🇳🇦 +264</option>
                        <option value="+977">🇳🇵 +977</option>
                        <option value="+31">🇳🇱 +31</option>
                        <option value="+64">🇳🇿 +64</option>
                        <option value="+505">🇳🇮 +505</option>
                        <option value="+227">🇳🇪 +227</option>
                        <option value="+234">🇳🇬 +234</option>
                        <option value="+850">🇰🇵 +850</option>
                        <option value="+389">🇲🇰 +389</option>
                        <option value="+47">🇳🇴 +47</option>
                        <option value="+968">🇴🇲 +968</option>
                        <option value="+92">🇵🇰 +92</option>
                        <option value="+970">🇵🇸 +970</option>
                        <option value="+507">🇵🇦 +507</option>
                        <option value="+595">🇵🇾 +595</option>
                        <option value="+51">🇵🇪 +51</option>
                        <option value="+63">🇵🇭 +63</option>
                        <option value="+48">🇵🇱 +48</option>
                        <option value="+351">🇵🇹 +351</option>
                        <option value="+974">🇶🇦 +974</option>
                        <option value="+40">🇷🇴 +40</option>
                        <option value="+7">🇷🇺 +7</option>
                        <option value="+250">🇷🇼 +250</option>
                        <option value="+966">🇸🇦 +966</option>
                        <option value="+221">🇸🇳 +221</option>
                        <option value="+381">🇷🇸 +381</option>
                        <option value="+65">🇸🇬 +65</option>
                        <option value="+421">🇸🇰 +421</option>
                        <option value="+386">🇸🇮 +386</option>
                        <option value="+27">🇿🇦 +27</option>
                        <option value="+82">🇰🇷 +82</option>
                        <option value="+211">🇸🇸 +211</option>
                        <option value="+34">🇪🇸 +34</option>
                        <option value="+94">🇱🇰 +94</option>
                        <option value="+249">🇸🇩 +249</option>
                        <option value="+46">🇸🇪 +46</option>
                        <option value="+41">🇨🇭 +41</option>
                        <option value="+963">🇸🇾 +963</option>
                        <option value="+886">🇹🇼 +886</option>
                        <option value="+992">🇹🇯 +992</option>
                        <option value="+255">🇹🇿 +255</option>
                        <option value="+66">🇹🇭 +66</option>
                        <option value="+228">🇹🇬 +228</option>
                        <option value="+216">🇹🇳 +216</option>
                        <option value="+90">🇹🇷 +90</option>
                        <option value="+993">🇹🇲 +993</option>
                        <option value="+256">🇺🇬 +256</option>
                        <option value="+380">🇺🇦 +380</option>
                        <option value="+971">🇦🇪 +971</option>
                        <option value="+44">🇬🇧 +44</option>
                        <option value="+1">🇺🇸 +1</option>
                        <option value="+598">🇺🇾 +598</option>
                        <option value="+998">🇺🇿 +998</option>
                        <option value="+58">🇻🇪 +58</option>
                        <option value="+84">🇻🇳 +84</option>
                        <option value="+967">🇾🇪 +967</option>
                        <option value="+260">🇿🇲 +260</option>
                        <option value="+263">🇿🇼 +263</option>
                    </select>
                    {addressFormData.countryCode === 'custom' && (
                      <div className="relative">
                        <input
                          type="text"
                          list="country-codes"
                          placeholder="+1"
                          value={addressFormData.customCode || '+'}
                          onChange={(e) => {
                            let value = e.target.value;
                            // Always ensure it starts with +
                            if (!value.startsWith('+')) {
                              value = '+' + value.replace(/\+/g, '');
                            }
                            // Only allow + and numbers
                            value = value.replace(/[^0-9+]/g, '');
                            setAddressFormData(prev => ({ ...prev, customCode: value }));
                          }}
                          onFocus={(e) => {
                            // If empty, set default +
                            if (!e.target.value || e.target.value === '') {
                              setAddressFormData(prev => ({ ...prev, customCode: '+' }));
                            }
                            // Move cursor to end
                            setTimeout(() => {
                              e.target.setSelectionRange(e.target.value.length, e.target.value.length);
                            }, 0);
                          }}
                          className="w-24 sm:w-28 border border-gray-300 px-2 py-2 focus:outline-none focus:border-gray-900 text-sm"
                          disabled={isUpdating}
                          autoFocus
                        />
                        <datalist id="country-codes">
                          <option value="+1">USA/Canada</option>
                          <option value="+7">Russia/Kazakhstan</option>
                          <option value="+20">Egypt</option>
                          <option value="+27">South Africa</option>
                          <option value="+30">Greece</option>
                          <option value="+31">Netherlands</option>
                          <option value="+32">Belgium</option>
                          <option value="+33">France</option>
                          <option value="+34">Spain</option>
                          <option value="+39">Italy</option>
                          <option value="+44">UK</option>
                          <option value="+49">Germany</option>
                          <option value="+52">Mexico</option>
                          <option value="+55">Brazil</option>
                          <option value="+60">Malaysia</option>
                          <option value="+61">Australia</option>
                          <option value="+81">Japan</option>
                          <option value="+82">South Korea</option>
                          <option value="+86">China</option>
                          <option value="+90">Turkey</option>
                          <option value="+91">India</option>
                          <option value="+92">Pakistan</option>
                          <option value="+880">Bangladesh</option>
                          <option value="+966">Saudi Arabia</option>
                          <option value="+971">UAE</option>
                        </datalist>
                      </div>
                    )}
                    <input
                      type="tel"
                      name="phone"
                      value={addressFormData.phone || ''}
                      onChange={(e) => setAddressFormData(prev => ({ ...prev, phone: e.target.value.replace(/[^0-9]/g, '') }))}
                      className="flex-1 min-w-[150px] border border-gray-300 px-2 sm:px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                      placeholder="1234567890"
                      disabled={isUpdating}
                      required
                    />
                  </div>
                  {addressFormData.phone && (
                    <div className="mt-1 space-y-1">
                      <p className="text-xs text-gray-500">
                        Full number: {addressFormData.countryCode === 'custom' ? addressFormData.customCode || '+' : addressFormData.countryCode} {addressFormData.phone}
                      </p>
                      {(() => {
                        const currentCode = addressFormData.countryCode === 'custom' ? (addressFormData.customCode || '+1') : addressFormData.countryCode;
                        const validation = validatePhoneLength(addressFormData.phone, currentCode);
                        return (
                          <p className={`text-xs font-medium ${validation.valid ? 'text-green-600' : 'text-red-600'}`}>
                            {validation.message}
                          </p>
                        );
                      })()}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                      City
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={addressFormData.city || ''}
                      onChange={(e) => setAddressFormData(prev => ({ ...prev, city: e.target.value }))}
                      className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                      disabled={isUpdating}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                      State
                    </label>
                    <input
                      type="text"
                      name="state"
                      value={addressFormData.state || ''}
                      onChange={(e) => setAddressFormData(prev => ({ ...prev, state: e.target.value }))}
                      className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                      disabled={isUpdating}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                      Country
                    </label>
                    <input
                      type="text"
                      name="country"
                      value={addressFormData.country || ''}
                      onChange={(e) => setAddressFormData(prev => ({ ...prev, country: e.target.value }))}
                      className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                      disabled={isUpdating}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                      ZIP Code
                    </label>
                    <input
                      type="text"
                      name="zipCode"
                      value={addressFormData.zipCode || ''}
                      onChange={(e) => setAddressFormData(prev => ({ ...prev, zipCode: e.target.value }))}
                      className="w-full border border-gray-300 px-3 py-2 text-sm sm:text-base focus:outline-none focus:border-gray-900"
                      disabled={isUpdating}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-2 sm:gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddressModalOpen(false);
                    setActiveSection('profile');
                  }}
                  disabled={isUpdating}
                  className="flex-1 border border-gray-300 px-3 sm:px-4 py-2 text-sm sm:text-base hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="flex-1 bg-black text-white px-3 sm:px-4 py-2 text-sm sm:text-base hover:bg-gray-800 transition-colors disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  {isUpdating ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-b-2 border-white"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Address
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {isOrderDetailModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => {
              setIsOrderDetailModalOpen(false);
              setSelectedOrder(null);
            }}
          />
          <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-4 sm:p-6 border-b sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-lg sm:text-xl font-semibold">Order Details</h2>
                <p className="text-xs sm:text-sm text-gray-500">Order #{selectedOrder.orderNumber || selectedOrder._id.slice(-8)}</p>
              </div>
              <button
                onClick={() => {
                  setIsOrderDetailModalOpen(false);
                  setSelectedOrder(null);
                }}
                className="text-gray-500 hover:text-gray-700 p-1"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              {/* Order Status & Date */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Order Status</p>
                  <span className={`text-xs px-3 py-1.5 rounded-full font-medium ${getStatusColor(selectedOrder.status)}`}>
                    {selectedOrder.status}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Payment Status</p>
                  <span className={`text-xs px-3 py-1.5 rounded-full font-medium ${
                    selectedOrder.paymentStatus === 'paid' || selectedOrder.paymentStatus === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : selectedOrder.paymentStatus === 'pending'
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {selectedOrder.paymentStatus || 'N/A'}
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500 mb-1">Order Placed</p>
                  <p className="text-sm font-medium">{formatDate(selectedOrder.createdAt)}</p>
                </div>
              </div>

              {/* Items Ordered */}
              <div>
                <h3 className="text-sm sm:text-base font-semibold mb-3 flex items-center gap-2">
                  <Package className="w-4 h-4 text-gray-600" />
                  Items Ordered ({selectedOrder.items?.length || 0})
                </h3>
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item, index) => {
                      // Image can be a string OR an object with url property
                      const rawImage = item.productSnapshot?.images?.[0] || item.image || item.product?.images?.[0] || null;
                      const imageUrl = typeof rawImage === 'object' ? rawImage?.url : rawImage;
                      const hasValidImage = imageUrl && typeof imageUrl === 'string' && imageUrl.trim() !== '';
                      
                      // Product name can be "name" or "title"
                      const productName = item.productSnapshot?.name || item.productSnapshot?.title || item.product?.name || item.product?.title || item.name || item.title || 'Unknown Product';
                      const productColor = item.variantSnapshot?.color || item.variant?.color || item.color || item.selectedColor || null;
                      const productSize = item.variantSnapshot?.size || item.variant?.size || item.size || item.selectedSize || null;
                      
                      return (
                      <div key={index} className="flex gap-3 p-3 border border-gray-200 bg-white">
                        {/* Product Image */}
                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 flex-shrink-0 relative overflow-hidden">
                          {hasValidImage ? (
                            <Image
                              src={imageUrl}
                              alt={productName}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                        </div>
                        {/* Product Details */}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm text-gray-900 line-clamp-2">
                            {productName}
                          </p>
                          {(productColor || productSize) && (
                            <p className="text-xs text-gray-500 mt-1">
                              {productSize && <span>Size: {productSize}</span>}
                              {productSize && productColor && <span> • </span>}
                              {productColor && <span>Color: {productColor}</span>}
                            </p>
                          )}
                          <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-gray-500">Qty: {item.quantity || 1}</p>
                            <p className="font-semibold text-sm">${item.price || item.productSnapshot?.price || 0}</p>
                          </div>
                        </div>
                      </div>
                    );
                    })
                  ) : (
                    <p className="text-sm text-gray-500 text-center py-4">No items found</p>
                  )}
                </div>
              </div>

              {/* Customer Details */}
              <div>
                <h3 className="text-sm sm:text-base font-semibold mb-3 flex items-center gap-2">
                  <User className="w-4 h-4 text-gray-600" />
                  Customer Details
                </h3>
                <div className="bg-gray-50 p-3 sm:p-4 border border-gray-200 space-y-3">
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Name</p>
                      <p className="text-sm font-medium">{selectedOrder.user?.name || user?.name || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Email</p>
                      <p className="text-sm font-medium break-all">{selectedOrder.user?.email || user?.email || 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-500">Phone</p>
                      <p className="text-sm font-medium">{selectedOrder.shippingAddress?.phone || selectedOrder.user?.phone || user?.phone || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Shipping Address */}
              <div>
                <h3 className="text-sm sm:text-base font-semibold mb-3 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-gray-600" />
                  Shipping Address
                </h3>
                <div className="bg-gray-50 p-3 sm:p-4 border border-gray-200">
                  {(() => {
                    // Check for shipping address under various possible field names from backend
                    const orderShippingAddress = selectedOrder.shippingAddress 
                      || selectedOrder.shipping_address 
                      || selectedOrder.deliveryAddress 
                      || selectedOrder.delivery_address
                      || selectedOrder.address;
                    
                    if (orderShippingAddress) {
                      // Backend uses: addressLine1, postalCode, firstName/lastName
                      // Frontend might send: street, zipCode, name
                      const addressParts = [
                        orderShippingAddress.addressLine1 || orderShippingAddress.street || orderShippingAddress.line1,
                        orderShippingAddress.addressLine2,
                        orderShippingAddress.city,
                        orderShippingAddress.state || orderShippingAddress.province,
                        orderShippingAddress.country,
                        orderShippingAddress.postalCode || orderShippingAddress.zipCode || orderShippingAddress.zip
                      ].filter(Boolean);
                      
                      if (addressParts.length > 0) {
                        return (
                          <p className="text-sm text-gray-700 leading-relaxed">
                            {addressParts.join(', ')}
                          </p>
                        );
                      }
                    }
                    return <p className="text-sm text-gray-500">No shipping address available</p>;
                  })()}
                </div>
              </div>

              {/* Order Summary */}
              <div>
                <h3 className="text-sm sm:text-base font-semibold mb-3">Order Summary</h3>
                <div className="bg-gray-50 p-3 sm:p-4 border border-gray-200 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal</span>
                    <span>${selectedOrder.totals?.subtotal || selectedOrder.subtotal || 0}</span>
                  </div>
                  {(selectedOrder.totals?.shipping || selectedOrder.shipping) && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Shipping</span>
                      <span>${selectedOrder.totals?.shipping || selectedOrder.shipping}</span>
                    </div>
                  )}
                  {(selectedOrder.totals?.tax || selectedOrder.tax) && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tax</span>
                      <span>${selectedOrder.totals?.tax || selectedOrder.tax}</span>
                    </div>
                  )}
                  {(selectedOrder.totals?.discount || selectedOrder.discount) && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Discount</span>
                      <span>-${selectedOrder.totals?.discount || selectedOrder.discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-semibold pt-2 border-t border-gray-200">
                    <span>Total</span>
                    <span>${selectedOrder.totals?.total || selectedOrder.totalAmount || 0}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 sm:p-6 border-t bg-gray-50 sticky bottom-0">
              <button
                onClick={() => {
                  setIsOrderDetailModalOpen(false);
                  setSelectedOrder(null);
                }}
                className="w-full bg-black text-white px-4 py-2.5 sm:py-3 hover:bg-gray-800 transition-colors text-sm sm:text-base font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
