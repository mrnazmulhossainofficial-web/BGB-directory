import { MapPin, PhoneCall, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ControlRoom, Unit } from '../types/directory';
import { ModalOverlay } from './ModalOverlay';

interface ControlRoomModalProps {
  isOpen: boolean;
  editingRoom: ControlRoom | null;
  units: Unit[];
  onClose: () => void;
  onSave: (
    data: Omit<ControlRoom, 'id'> & { id?: string }
  ) => void;
}

export function ControlRoomModal({
  isOpen,
  editingRoom,
  units,
  onClose,
  onSave,
}: ControlRoomModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [phone, setPhone] = useState('');
  const [tnt, setTnt] = useState('');
  const [priority, setPriority] = useState<'critical' | 'high'>('critical');
  const [unitId, setUnitId] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingRoom) {
      setTitle(editingRoom.titleEn);
      setSubtitle(editingRoom.subtitleEn);
      setPhone(editingRoom.phone);
      setTnt(editingRoom.tnt);
      setPriority(editingRoom.priority);
      setUnitId(editingRoom.unitId);
      setLat(editingRoom.lat !== undefined ? String(editingRoom.lat) : '');
      setLng(editingRoom.lng !== undefined ? String(editingRoom.lng) : '');
    } else {
      setTitle('');
      setSubtitle('24/7 Duty Desk');
      setPhone('+88017696');
      setTnt('');
      setPriority('critical');
      setUnitId(units[0]?.id ?? '');
      setLat('');
      setLng('');
    }
    setError(null);
  }, [isOpen, editingRoom, units]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedTitle) {
      setError('Control room or desk title is required.');
      return;
    }
    if (!trimmedPhone) {
      setError('Mobile number is required.');
      return;
    }

    const hasLat = lat.trim() !== '';
    const hasLng = lng.trim() !== '';
    let parsedLat: number | undefined;
    let parsedLng: number | undefined;

    if (hasLat || hasLng) {
      if (!hasLat || !hasLng) {
        setError('Provide both Latitude and Longitude, or leave both empty.');
        return;
      }
      parsedLat = Number.parseFloat(lat.trim());
      parsedLng = Number.parseFloat(lng.trim());
      if (
        Number.isNaN(parsedLat) ||
        Number.isNaN(parsedLng) ||
        parsedLat < -90 ||
        parsedLat > 90 ||
        parsedLng < -180 ||
        parsedLng > 180
      ) {
        setError('Enter valid GPS coordinates (Latitude -90 to 90, Longitude -180 to 180).');
        return;
      }
    }

    const cleanSubtitle = subtitle.trim() || 'Emergency Desk';

    onSave({
      id: editingRoom?.id,
      titleEn: trimmedTitle,
      titleBn: trimmedTitle,
      subtitleEn: cleanSubtitle,
      subtitleBn: cleanSubtitle,
      phone: trimmedPhone,
      tnt: tnt.trim(),
      priority,
      unitId: unitId || '',
      lat: parsedLat,
      lng: parsedLng,
    });
    onClose();
  };

  return (
    <ModalOverlay
      layer="base"
      ariaLabelledBy="control-room-modal-title"
      paddingClass="p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-red-100 bg-red-50/70 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#DC2626] text-white inline-flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="control-room-modal-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                {editingRoom ? 'Edit Emergency Control Room' : 'Add Emergency Number'}
              </h2>
              <p className="text-xs text-red-800/80 truncate">
                Shown in the pinned top quick-dial strip
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white text-slate-500 hover:text-slate-900 inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Control Room / Desk Title *
            </label>
            <input
              required
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. HQ Operations Control"
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Command / Desk Label
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. North-West Region"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Priority Level
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'critical' | 'high')}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
              >
                <option value="critical">Critical (24/7)</option>
                <option value="high">High Priority</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number *
              </label>
              <input
                required
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+8801769600000"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                TNT / Intercom Number
              </label>
              <input
                type="text"
                value={tnt}
                onChange={(e) => setTnt(e.target.value)}
                placeholder="e.g. 9650001"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <MapPin className="w-3.5 h-3.5 text-[#064E3B]" />
              <span>Map Location (Optional)</span>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Linked Unit
              </label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
              >
                <option value="">None (use custom coordinates only)</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nameEn} ({u.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Latitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="e.g. 23.7382"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Longitude (optional)
                </label>
                <input
                  type="number"
                  step="any"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="e.g. 90.3712"
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white font-mono tabular-nums text-xs text-slate-900 focus:border-[#064E3B] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
            >
              {editingRoom ? 'Save Changes' : 'Add Number'}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}
