import { NextResponse } from 'next/server';

export async function GET(request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id');
  const orderId = url.searchParams.get('order_id');
  const status = url.searchParams.get('status');
  const token = request.cookies.get('auth_token')?.value;

  // If there's an order ID or session ID, notify backend of failure
  if (orderId || sessionId) {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/payments/failure`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': 'Bearer ' + token } : {})
        },
        body: JSON.stringify({ session_id: sessionId, order_id: orderId, status: status })
      });
    } catch (err) {
      console.error('Failure callback error:', err);
    }
  }

  return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/payment/failure`);
}


