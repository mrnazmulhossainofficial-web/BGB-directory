import { AlertCircle, Building2, CheckCircle2, MapPin, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TEXT } from '../data/translations';
import type { Language, Unit } from '../types/directory';
import { LocationPickerSection } from './LocationPickerMap';
import { ModalOverlay } from './ModalOverlay';

interface EditUnitLocationModalProps {
  unit: Unit | null;
  lang: Language;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
  onClose: () => void;
  onSave: (updated: Unit) => void;
}

export function EditUnitLocationModal({
  unit,
  lang,
  hasMapsKey,
  quotaExceeded,
  onClose,
  onSave,
}: EditUnitLocationModalProps) {
  const t = TEXT[lang];

  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [tnt, setTnt] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [addressEn, setAddressEn] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!unit) return;
    setNameEn(unit.nameEn);
    setCode(unit.code);
    setPhone(unit.phone);
    setTnt(unit.tnt ?? '');
    setLat(
      typeof unit.lat === 'number' && Number.isFinite(unit.lat)
        ? String(unit.lat)
        : ''
    );
    setLng(
      typeof unit.lng === 'number' && Number.isFinite(unit.lng)
        ? String(unit.lng)
        : ''
    );
    setAddressEn(unit.addressEn);
    setFormError(null);
  }, [unit]);

  if (!unit) return null;

  const hasLat = lat.trim() !== '';
  const hasLng = lng.trim() !== '';
  const parsedLat = hasLat ? Number.parseFloat(lat.trim()) : null;
  const parsedLng = hasLng ? Number.parseFloat(lng.trim()) : null;
  const willEnableMap =
    parsedLat !== null &&
    parsedLng !== null &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) {
      setFormError('Unit name is required.');
      return;
    }

    if (hasLat !== hasLng) {
      setFormError('Please provide both Latitude and Longitude, or leave both empty.');
      return;
    }

    if (hasLat && hasLng) {
      if (
        parsedLat === null ||
        parsedLng === null ||
        !Number.isFinite(parsedLat) ||
        !Number.isFinite(parsedLng)
      ) {
        setFormError('Latitude and Longitude must be valid decimal numbers.');
        return;
      }
      if (parsedLat < -90 || parsedLat > 90) {
        setFormError('Latitude must be between -90 and 90.');
        return;
      }
      if (parsedLng < -180 || parsedLng > 180) {
        setFormError('Longitude must be between -180 and 180.');
        return;
      }
    }

    setFormError(null);
    onSave({
      ...unit,
      nameEn: nameEn.trim(),
      nameBn: nameEn.trim(),
      code: code.trim().toUpperCase() || unit.code,
      phone: phone.trim(),
      tnt: tnt.trim() || undefined,
      lat: parsedLat,
      lng: parsedLng,
      addressEn: addressEn.trim(),
      addressBn: addressEn.trim(),
    });
  };

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="edit-unit-location-title"
      paddingClass="p-3 sm:p-5"
      onClose={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92%] min-h-0 bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden overscroll-contain"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-[#064E3B] text-white flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#F59E0B]">
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Unit Info / Map Location</span>
            </div>
            <h2
              id="edit-unit-location-title"
              className="text-lg font-bold mt-0.5 leading-tight truncate"
            >
              {unit.nameEn}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto clean-scroll p-5 sm:p-6 space-y-5">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Interactive 3-in-1 Location Picker */}
          <LocationPickerSection
            lat={lat}
            lng={lng}
            hasMapsKey={hasMapsKey}
            quotaExceeded={quotaExceeded}
            onCoordsChange={(nextLat, nextLng) => {
              setLat(nextLat);
              setLng(nextLng);
              if (formError) setFormError(null);
            }}
            onSuggestedAddress={(suggested) => {
              if (!addressEn.trim()) {
                setAddressEn(suggested);
              }
            }}
          />

          {/* Unit Details Fields */}
          <div className="space-y-3 pt-1">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Unit Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Unit Name *
                </label>
                <input
                  required
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  {t.unitCode}
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  {t.unitPhone}
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  {t.unitTnt}
                </label>
                <input
                  type="text"
                  value={tnt}
                  onChange={(e) => setTnt(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-1">
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Location Address
                </label>
                <input
                  type="text"
                  value={addressEn}
                  onChange={(e) => setAddressEn(e.target.value)}
                  placeholder="e.g. Pilkhana, Dhaka"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
            {willEnableMap ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#064E3B] shrink-0" />
                <span className="text-[#064E3B] font-medium">
                  Saving will enable View on Map & Get Directions for this unit.
                </span>
              </>
            ) : (
              <>
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Drop a pin or enter coordinates to enable map directions.</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-medium text-slate-700 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Save Location</span>
            </button>
          </div>
        </div>
      </form>
    </ModalOverlay>
  );
}
