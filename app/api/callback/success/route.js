import { NextResponse } from 'next/server';

export async function GET(request) {
  const url = new URL(request.url);
  const sessionId = url.searchParams.get('session_id');
  const orderId = url.searchParams.get('order_id');
  const mock = url.searchParams.get('mock');
  const txnid = url.searchParams.get('txnid');
  const hash = url.searchParams.get('hash');
  const token = request.cookies.get('auth_token')?.value;

  if (!sessionId && !orderId) {
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/payment/failure`);
  }

  try {
    // For GET (usually initial redirect or manual visit), we pass what we have
    // If mock, we pass mock flag
    const body = {
      session_id: sessionId,
      order_id: orderId,
      txnid: txnid,
      hash: hash
    };
    if (mock) body['$mock'] = 'true';

    const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/payments/success`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': 'Bearer ' + token } : {})
      },
      body: JSON.stringify(body)
    });

    const data = await res.json();

    if (res.ok && data.orderId) {
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/payment/success/${data.orderId}`);
    } else {
      console.error('Payment finalization failed (GET):', data);
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/payment/failure`);
    }
  } catch (err) {
    console.error('Callback error (GET):', err);
    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_BASE_URL}/payment/failure`);
  }
}

