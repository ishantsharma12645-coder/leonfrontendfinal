"use client";

import { X } from 'lucide-react';

const AddressModal = ({ isOpen, onClose, addressData, onChange, onSubmit, isUpdating }) => {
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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-[#171717]">
            {addressData.street ? 'Edit Delivery Address' : 'Add Delivery Address'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Street Address *
            </label>
            <input
              type="text"
              name="street"
              value={addressData.street}
              onChange={onChange}
              placeholder="Enter street address"
              className="w-full px-4 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <div className="flex gap-2">
              <select
                name="countryCode"
                value={addressData.countryCode || '+1'}
                onChange={onChange}
                className="border border-gray-300 px-2 py-2 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent bg-white text-sm max-w-[140px]"
              >
                <option value="+93">🇦🇫 +93</option>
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
              <input
                type="tel"
                name="phone"
                value={addressData.phone || ''}
                onChange={(e) => {
                  const numbersOnly = e.target.value.replace(/[^0-9]/g, '');
                  onChange({ target: { name: 'phone', value: numbersOnly } });
                }}
                placeholder="1234567890"
                className="flex-1 px-3 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
                required
              />
            </div>
            {addressData.phone && (
              <div className="mt-1 space-y-1">
                <p className="text-xs text-gray-500">
                  Full number: {addressData.countryCode || '+1'} {addressData.phone}
                </p>
                {(() => {
                  const validation = validatePhoneLength(addressData.phone, addressData.countryCode || '+1');
                  return (
                    <p className={`text-xs font-medium ${validation.valid ? 'text-green-600' : 'text-red-600'}`}>
                      {validation.message}
                    </p>
                  );
                })()}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                City *
              </label>
              <input
                type="text"
                name="city"
                value={addressData.city || ''}
                onChange={onChange}
                placeholder="City"
                className="w-full px-4 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                State/Province *
              </label>
              <input
                type="text"
                name="state"
                value={addressData.state || ''}
                onChange={onChange}
                placeholder="Enter state or province"
                className="w-full px-4 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ZIP Code
              </label>
              <input
                type="text"
                name="zipCode"
                value={addressData.zipCode || ''}
                onChange={onChange}
                placeholder="ZIP Code"
                className="w-full px-4 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Country
              </label>
              <input
                type="text"
                name="country"
                value={addressData.country || ''}
                onChange={onChange}
                placeholder="Country"
                className="w-full px-4 py-2 border border-gray-300 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#b9965d] focus:border-transparent"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              disabled={isUpdating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-[#171717] text-white font-medium hover:bg-[#2a2a2a] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isUpdating}
            >
              {isUpdating ? 'Saving...' : 'Save Address'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddressModal;
