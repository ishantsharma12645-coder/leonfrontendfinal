import { create } from 'zustand';
import { toast } from '@/hooks/use-toast';

const useAddressStore = create((set, get) => ({
  addresses: [],
  defaultAddress: null,
  loading: false,
  error: null,

  fetchAddresses: async () => {
    set({ loading: true, error: null });
    try {
      const token = require('./authStore').default.getState().token;
      if (!token) throw new Error('Session expired. Please login again.');
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/addresses`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch addresses');
      set({ addresses: data.data.addresses || [], defaultAddress: data.data.defaultAddress || null, loading: false });
      return { success: true, data: data.data };
    } catch (error) {
      set({ loading: false, error: error.message });
      toast({ title: error.message });
      return { success: false, error: error.message };
    }
  },

  addAddress: async (address) => {
    set({ loading: true, error: null });
    try {
      const token = require('./authStore').default.getState().token;
      if (!token) throw new Error('Session expired. Please login again.');
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/addresses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(address)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add address');
      await get().fetchAddresses();
      toast({ title: 'Address added successfully!' });
      return { success: true, data: data.data };
    } catch (error) {
      set({ loading: false, error: error.message });
      toast({ title: error.message });
      return { success: false, error: error.message };
    }
  },

  updateAddress: async (addressId, updates) => {
    set({ loading: true, error: null });
    try {
      const token = require('./authStore').default.getState().token;
      if (!token) throw new Error('Session expired. Please login again.');
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/addresses/${addressId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update address');
      await get().fetchAddresses();
      toast({ title: 'Address updated successfully!' });
      return { success: true, data: data.data };
    } catch (error) {
      set({ loading: false, error: error.message });
      toast({ title: error.message });
      return { success: false, error: error.message };
    }
  },

  deleteAddress: async (addressId) => {
    set({ loading: true, error: null });
    try {
      const token = require('./authStore').default.getState().token;
      if (!token) throw new Error('Session expired. Please login again.');
      const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/addresses/${addressId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete address');
      await get().fetchAddresses();
      toast({ title: 'Address deleted successfully!' });
      return { success: true };
    } catch (error) {
      set({ loading: false, error: error.message });
      toast({ title: error.message });
      return { success: false, error: error.message };
    }
  },

  setDefaultAddress: async (addressId) => {
    return await get().updateAddress(addressId, { isDefault: true });
  },

  clearError: () => set({ error: null })
}));

export default useAddressStore;
