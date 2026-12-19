import { Building2, Network, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import {
  BRANCH_CATEGORY_LABELS,
  BRANCH_CATEGORY_ORDER,
  RANK_OPTIONS,
  TEXT,
} from '../data/translations';
import type {
  BranchCategory,
  Language,
  Unit,
  UnitAppointment,
  UnitBranch,
} from '../types/directory';

interface AppointmentFormProps {
  unit: Unit;
  initial?: UnitAppointment | null;
  lang: Language;
  onCancel: () => void;
  onSave: (data: Omit<UnitAppointment, 'id'> & { id?: string }) => void;
}

export function AppointmentInlineForm({
  unit,
  initial,
  lang,
  onCancel,
  onSave,
}: AppointmentFormProps) {
  const t = TEXT[lang];
  const isEditing = Boolean(initial);

  const [titleEn, setTitleEn] = useState(initial?.titleEn ?? '');
  const [shortCode, setShortCode] = useState(initial?.shortCode ?? '');
  const [rankEn, setRankEn] = useState(initial?.rankEn ?? 'Major');
  const [seniorityOrder, setSeniorityOrder] = useState(
    String(initial?.seniorityOrder ?? 5)
  );
  const [mobile, setMobile] = useState(initial?.mobile ?? '');
  const [intercom, setIntercom] = useState(initial?.intercom ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim()) return;
    const rankMeta =
      RANK_OPTIONS.find((r) => r.rankEn === rankEn) ?? RANK_OPTIONS[4];
    const parsedOrder = Number.parseInt(seniorityOrder, 10);

    onSave({
      id: initial?.id,
      unitId: unit.id,
      titleEn: titleEn.trim(),
      titleBn: titleEn.trim(),
      shortCode: shortCode.trim() || titleEn.trim().slice(0, 10),
      rankEn: rankMeta.rankEn,
      rankBn: rankMeta.rankEn,
      seniorityOrder: Number.isNaN(parsedOrder) ? rankMeta.rankOrder : parsedOrder,
      mobile: mobile.trim(),
      intercom: intercom.trim(),
      email: email.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-amber-200/70">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <UserPlus className="w-4 h-4 text-[#064E3B]" />
          <span>{isEditing ? t.editAppointmentTitle : t.addAppointmentShort}</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="w-7 h-7 rounded-md hover:bg-amber-200/60 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Appointment Title *
          </label>
          <input
            required
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="e.g. Commanding Officer (CO)"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.apptShortCode}
          </label>
          <input
            type="text"
            value={shortCode}
            onChange={(e) => setShortCode(e.target.value)}
            placeholder="CO / 2IC / Adjutant / QM"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.rank}
          </label>
          <select
            value={rankEn}
            onChange={(e) => setRankEn(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          >
            {RANK_OPTIONS.map((r) => (
              <option key={r.rankEn} value={r.rankEn}>
                {r.rankEn}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.seniorityOrder} *
          </label>
          <input
            required
            type="number"
            min={1}
            max={99}
            value={seniorityOrder}
            onChange={(e) => setSeniorityOrder(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
          <span className="text-[10px] text-slate-500">{t.seniorityHint}</span>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.officialMobile}
          </label>
          <input
            type="text"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="017XXXXXXXX"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.intercom}
          </label>
          <input
            type="text"
            value={intercom}
            onChange={(e) => setIntercom(e.target.value)}
            placeholder="03426-75101"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.email}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="appointment@bgb.gov.bd"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold cursor-pointer"
        >
          {isEditing ? t.saveChanges : t.submitAppointment}
        </button>
      </div>
    </form>
  );
}

interface BranchFormProps {
  unit: Unit;
  initial?: UnitBranch | null;
  lang: Language;
  onCancel: () => void;
  onSave: (data: Omit<UnitBranch, 'id'> & { id?: string }) => void;
}

export function BranchInlineForm({
  unit,
  initial,
  lang,
  onCancel,
  onSave,
}: BranchFormProps) {
  const t = TEXT[lang];
  const isEditing = Boolean(initial);

  const [category, setCategory] = useState<BranchCategory>(
    initial?.category ?? 'gs'
  );
  const [nameEn, setNameEn] = useState(initial?.nameEn ?? '');
  const [deskEn, setDeskEn] = useState(initial?.deskEn ?? '');
  const [mobile, setMobile] = useState(initial?.mobile ?? '');
  const [tnt, setTnt] = useState(initial?.tnt ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    onSave({
      id: initial?.id,
      unitId: unit.id,
      category,
      nameEn: nameEn.trim(),
      nameBn: nameEn.trim(),
      deskEn: deskEn.trim() || BRANCH_CATEGORY_LABELS[category].en,
      deskBn: deskEn.trim() || BRANCH_CATEGORY_LABELS[category].en,
      mobile: mobile.trim(),
      tnt: tnt.trim(),
      email: email.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-200/70">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Network className="w-4 h-4 text-[#064E3B]" />
          <span>{isEditing ? t.editBranchTitle : t.addBranchShort}</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="w-7 h-7 rounded-md hover:bg-emerald-200/60 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.branchCategory}
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as BranchCategory)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          >
            {BRANCH_CATEGORY_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {BRANCH_CATEGORY_LABELS[cat].en}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Branch / Desk Name *
          </label>
          <input
            required
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder="e.g. Q Branch / MT Section"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Desk Description
          </label>
          <input
            type="text"
            value={deskEn}
            onChange={(e) => setDeskEn(e.target.value)}
            placeholder="e.g. Ration & Transport Desk"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.officialMobile}
          </label>
          <input
            type="text"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="017XXXXXXXX"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.intercom}
          </label>
          <input
            type="text"
            value={tnt}
            onChange={(e) => setTnt(e.target.value)}
            placeholder="03426-75112"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            {t.email}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="branch@bgb.gov.bd"
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold cursor-pointer"
        >
          {isEditing ? t.saveChanges : t.submitBranch}
        </button>
      </div>
    </form>
  );
}

interface EditUnitFormProps {
  unit: Unit;
  lang: Language;
  onCancel: () => void;
  onSave: (updated: Unit) => void;
}

export function UnitInfoInlineForm({
  unit,
  lang,
  onCancel,
  onSave,
}: EditUnitFormProps) {
  const t = TEXT[lang];

  const [nameEn, setNameEn] = useState(unit.nameEn);
  const [code, setCode] = useState(unit.code);
  const [phone, setPhone] = useState(unit.phone);
  const [tnt, setTnt] = useState(unit.tnt ?? '');
  const [lat, setLat] = useState(
    typeof unit.lat === 'number' && Number.isFinite(unit.lat) ? String(unit.lat) : ''
  );
  const [lng, setLng] = useState(
    typeof unit.lng === 'number' && Number.isFinite(unit.lng) ? String(unit.lng) : ''
  );
  const [addressEn, setAddressEn] = useState(unit.addressEn);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim()) return;

    const hasLat = lat.trim() !== '';
    const hasLng = lng.trim() !== '';
    const parsedLat = hasLat ? Number.parseFloat(lat.trim()) : null;
    const parsedLng = hasLng ? Number.parseFloat(lng.trim()) : null;

    if (hasLat !== hasLng) return;
    if (
      (parsedLat !== null && Number.isNaN(parsedLat)) ||
      (parsedLng !== null && Number.isNaN(parsedLng))
    ) {
      return;
    }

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
    <form
      onSubmit={handleSubmit}
      className="bg-slate-50 border border-slate-300 rounded-xl p-4 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Building2 className="w-4 h-4 text-[#064E3B]" />
          <span>{t.editUnitInfo}</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="w-7 h-7 rounded-md hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center cursor-pointer"
          aria-label={t.cancel}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Unit Name *
          </label>
          <input
            required
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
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
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:border-[#064E3B] focus:outline-none"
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
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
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
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              {t.latitude}
            </label>
            <input
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Optional"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-700 mb-1">
              {t.longitude}
            </label>
            <input
              type="number"
              step="any"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Optional"
              className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs focus:border-[#064E3B] focus:outline-none"
            />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-[11px] font-medium text-slate-700 mb-1">
            Location Address
          </label>
          <input
            type="text"
            value={addressEn}
            onChange={(e) => setAddressEn(e.target.value)}
            className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs focus:border-[#064E3B] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
        >
          {t.cancel}
        </button>
        <button
          type="submit"
          className="h-9 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold cursor-pointer"
        >
          {t.saveChanges}
        </button>
      </div>
    </form>
  );
}
