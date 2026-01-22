"use client";

import { MapPin, Pencil } from 'lucide-react';

const DeliveryAddressCard = ({ address, onEdit }) => {
  const hasAddress = address?.street && address?.city && address?.phone;
  
  return (
    <div className="bg-white border border-gray-200 shadow-sm p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#b9965d]/10 flex items-center justify-center">
            <MapPin className="w-5 h-5 text-[#b9965d]" />
          </div>
          <h3 className="text-lg text-[#171717] font-semibold">Delivery Address</h3>
        </div>
        {onEdit && (
          <button 
            className="text-gray-600 hover:text-[#171717] transition-colors flex items-center gap-1.5 text-sm"
            onClick={onEdit}
          >
            <Pencil className="w-4 h-4" />
            {hasAddress ? 'Edit' : 'Add'}
          </button>
        )}
      </div>

      {hasAddress ? (
        <div className="space-y-1 text-[#171717]">
          {address.name && <p className="font-medium">{address.name}</p>}
          <p className="text-gray-600">{address.street}</p>
          <p className="text-gray-600">
            {address.city}{address.state && `, ${address.state}`}{address.zipCode && ` ${address.zipCode}`}
          </p>
          {address.country && <p className="text-gray-600">{address.country}</p>}
          <p className="text-gray-600 pt-2">{address.phone}</p>
        </div>
      ) : (
        <div className="py-4">
          <p className="text-gray-500 text-sm mb-4">Please add your delivery address to continue</p>
          {onEdit && (
            <button
              onClick={onEdit}
              className="px-4 py-2 bg-black text-white text-sm font-medium hover:bg-gray-800 transition"
            >
              Add Address
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default DeliveryAddressCard;
