"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/hooks/use-toast";
import useAuthStore from "@/lib/store/authStore";

function AuthSuccessContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const loginWithToken = useAuthStore((state) => state.loginWithToken);
    const [status, setStatus] = useState("Finalizing login...");

    useEffect(() => {
        const token = searchParams.get('token');

        if (!token) {
            toast({ title: "Login failed: No token received" });
            router.push('/auth');
            return;
        }

        // 1. Fetch User Data using the token
        const completeLogin = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/auth/me`, {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data = await res.json();

                if (data.success) {
                    await loginWithToken(token, data.data.user);
                    
                    // ALWAYS sync guest cart after OAuth login
                    const cartStore = require('@/lib/store/cartStore').default;
                    const guestCart = cartStore.getState().guestCart || [];
                    
                    if (guestCart.length > 0) {
                        setStatus("Syncing your cart...");
                        await cartStore.getState().syncGuestCart();
                    }
                    
                    // Check if user was trying to checkout
                    const pendingCheckout = typeof window !== 'undefined' 
                        ? sessionStorage.getItem('pendingCheckout')
                        : null;

                    if (pendingCheckout) {
                        sessionStorage.removeItem('pendingCheckout');
                        toast({ title: "Welcome! Proceeding to checkout..." });
                        router.push('/order/overview');
                    } else {
                        toast({ title: "Welcome back!" });
                        router.push('/');
                    }
                } else {
                    throw new Error(data.message || 'Failed to fetch user');
                }
            } catch (err) {
                console.error(err);
                toast({ title: "Authentication failed" });
                router.push('/auth');
            }
        };

        completeLogin();

    }, [searchParams, router, loginWithToken]);

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mb-4"></div>
            <h2 className="text-xl font-medium text-gray-900">{status}</h2>
        </div>
    );
}

export default function AuthSuccessPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AuthSuccessContent />
        </Suspense>
    );
}
