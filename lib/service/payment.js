class PaymentService {
	async createCheckout({ shippingAddress, billingAddress, useSameAddressForBilling = true } = {}) {
		const token = typeof window !== 'undefined' ? (require('../store/authStore').default.getState().getToken?.() || null) : null;
		
		const requestBody = { shippingAddress, billingAddress, useSameAddressForBilling };
		console.log('💳 Creating checkout with data:', requestBody);
		
		const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/payments/create-checkout`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: `Bearer ${token}` } : {})
			},
			body: JSON.stringify(requestBody)
		});

		const data = await res.json();
		console.log('💳 Backend response:', { status: res.status, data });
		
		if (!res.ok) {
			const errorMsg = data.message || data.error || 'Failed to create checkout session';
			console.error('💳 Payment error details:', data);
			throw new Error(errorMsg);
		}
		return data;
	}

	async finalize(session_id) {
		const token = typeof window !== 'undefined' ? (require('../store/authStore').default.getState().getToken?.() || null) : null;
		const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/payments/finalize`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: `Bearer ${token}` } : {})
			},
			body: JSON.stringify({ session_id })
		});
		return res.json();
	}
}

export const paymentService = new PaymentService();