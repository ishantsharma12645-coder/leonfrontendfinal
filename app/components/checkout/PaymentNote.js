"use client";

import { CreditCard, Lock } from 'lucide-react';

const PaymentNote = () => {
  return (
    <div className="bg-white border border-gray-200 shadow-sm p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-[#b9965d]/10 flex items-center justify-center shrink-0">
          <CreditCard className="w-5 h-5 text-[#b9965d]" />
        </div>
        <div>
          <h3 className="text-base text-[#171717] font-semibold mb-1">Payment Method</h3>
          <p className="text-sm text-gray-600">
            You will choose your payment method on the next step.
          </p>
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Lock className="w-3.5 h-3.5" />
          <span>Secure checkout powered by Stripe</span>
        </div>
      </div>
    </div>
  );
};

export default PaymentNote;
