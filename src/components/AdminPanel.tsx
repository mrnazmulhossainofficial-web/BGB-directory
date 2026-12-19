import {
  ArrowRightLeft,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Network,
  RotateCcw,
  Upload,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { SAMPLE_APPT_CSV_CONTENT } from '../data/unitDirectoryData';
import {
  BRANCH_CATEGORY_LABELS,
  BRANCH_CATEGORY_ORDER,
  RANK_OPTIONS,
  TEXT,
  UNIT_TYPE_LABELS,
} from '../data/translations';
import type {
  BranchCategory,
  Language,
  TransferRecord,
  Unit,
  UnitAppointment,
  UnitBranch,
  UnitCategory,
  UnitType,
} from '../types/directory';
import {
  getRankOrder,
  getUnitName,
  parseCsvAppointments,
  type ParsedCsvAppointment,
} from '../utils/formatters';
import { LocationPickerSection } from './LocationPickerMap';

interface AdminPanelProps {
  lang: Language;
  units: Unit[];
  appointments: UnitAppointment[];
  unitById: Record<string, Unit>;
  transfers: TransferRecord[];
  onAddUnit: (unit: Unit) => void;
  onAddAppointment: (appt: UnitAppointment) => void;
  onAddBranch: (branch: UnitBranch) => void;
  onImportAppointments: (appts: UnitAppointment[]) => void;
  onOpenTransfer: (appt: UnitAppointment) => void;
  onResetDemo: () => void;
  onChangePin: () => void;
  onLockAdmin: () => void;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
}

type AdminSubTab = 'unit' | 'appointment' | 'branch' | 'transfers' | 'import';

export function AdminPanel({
  lang,
  units,
  appointments,
  unitById,
  transfers,
  onAddUnit,
  onAddAppointment,
  onAddBranch,
  onImportAppointments,
  onOpenTransfer,
  onResetDemo,
  onChangePin,
  onLockAdmin,
  hasMapsKey,
  quotaExceeded,
}: AdminPanelProps) {
  const t = TEXT[lang];
  const [subTab, setSubTab] = useState<AdminSubTab>('unit');

  // Add Unit Form
  const [unitNameEn, setUnitNameEn] = useState('');
  const [unitCode, setUnitCode] = useState('');
  const [unitCategory, setUnitCategory] = useState<UnitCategory>('field');
  const [unitType, setUnitType] = useState<UnitType>('bop');
  const [parentId, setParentId] = useState('hq-pilkhana');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [unitPhone, setUnitPhone] = useState('');
  const [unitTnt, setUnitTnt] = useState('');
  const [addressEn, setAddressEn] = useState('');
  const [unitFormError, setUnitFormError] = useState<string | null>(null);

  // Add Appointment Form
  const [apptUnitId, setApptUnitId] = useState('bn-2');
  const [apptTitleEn, setApptTitleEn] = useState('');
  const [apptShortCode, setApptShortCode] = useState('');
  const [apptRankEn, setApptRankEn] = useState('Major');
  const [apptMobile, setApptMobile] = useState('');
  const [apptIntercom, setApptIntercom] = useState('');
  const [apptEmail, setApptEmail] = useState('');

  // Add Branch Form
  const [brUnitId, setBrUnitId] = useState('bn-2');
  const [brCategory, setBrCategory] = useState<BranchCategory>('gs');
  const [brNameEn, setBrNameEn] = useState('');
  const [brDeskEn, setBrDeskEn] = useState('');
  const [brMobile, setBrMobile] = useState('');
  const [brTnt, setBrTnt] = useState('');
  const [brEmail, setBrEmail] = useState('');

  // Bulk CSV Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedRows, setParsedRows] = useState<ParsedCsvAppointment[]>([]);

  const unitByCode = useMemo(() => {
    const map: Record<string, Unit> = {};
    for (const u of units) {
      map[u.code] = u;
    }
    return map;
  }, [units]);

  const handleSubmitUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitNameEn.trim()) return;
    const hasLat = lat.trim() !== '';
    const hasLng = lng.trim() !== '';
    if (hasLat !== hasLng) {
      setUnitFormError('Please provide both Latitude and Longitude, or leave both empty.');
      return;
    }
    const parsedLat = hasLat ? Number.parseFloat(lat.trim()) : null;
    const parsedLng = hasLng ? Number.parseFloat(lng.trim()) : null;
    if (
      (parsedLat !== null && (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90)) ||
      (parsedLng !== null && (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180))
    ) {
      setUnitFormError('Enter valid coordinates (Latitude -90 to 90, Longitude -180 to 180).');
      return;
    }
    setUnitFormError(null);
    const parent = unitById[parentId];
    const id = `unit-${Date.now()}`;
    onAddUnit({
      id,
      code:
        unitCode.trim().toUpperCase() ||
        `UNIT-${Math.floor(100 + Math.random() * 899)}`,
      nameEn: unitNameEn.trim(),
      nameBn: unitNameEn.trim(),
      category: unitCategory,
      type: unitType,
      parentId: parentId || null,
      regionId:
        unitType === 'region'
          ? id
          : parent?.regionId ?? (parent?.type === 'region' ? parent.id : null),
      sectorId:
        unitType === 'sector'
          ? id
          : parent?.sectorId ?? (parent?.type === 'sector' ? parent.id : null),
      battalionId:
        unitType === 'battalion'
          ? id
          : parent?.battalionId ?? (parent?.type === 'battalion' ? parent.id : null),
      lat: parsedLat,
      lng: parsedLng,
      addressEn: addressEn.trim(),
      addressBn: addressEn.trim(),
      phone: unitPhone.trim(),
      tnt: unitTnt.trim() || undefined,
    });
    setUnitNameEn('');
    setUnitCode('');
    setLat('');
    setLng('');
    setUnitPhone('');
    setAddressEn('');
    setUnitTnt('');
  };

  const handleSubmitAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitleEn.trim()) return;
    const rankMeta =
      RANK_OPTIONS.find((r) => r.rankEn === apptRankEn) ?? RANK_OPTIONS[4];
    const unit = unitById[apptUnitId] ?? units[0];
    onAddAppointment({
      id: `appt-${Date.now()}`,
      unitId: unit.id,
      titleEn: apptTitleEn.trim(),
      titleBn: apptTitleEn.trim(),
      shortCode: apptShortCode.trim() || apptTitleEn.trim().slice(0, 8),
      rankEn: rankMeta.rankEn,
      rankBn: rankMeta.rankEn,
      seniorityOrder: rankMeta.rankOrder,
      mobile: apptMobile.trim(),
      intercom: apptIntercom.trim(),
      email: apptEmail.trim(),
    });
    setApptTitleEn('');
    setApptShortCode('');
    setApptMobile('');
    setApptIntercom('');
    setApptEmail('');
  };

  const handleSubmitBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!brNameEn.trim()) return;
    const unit = unitById[brUnitId] ?? units[0];
    onAddBranch({
      id: `br-${Date.now()}`,
      unitId: unit.id,
      category: brCategory,
      nameEn: brNameEn.trim(),
      nameBn: brNameEn.trim(),
      deskEn: brDeskEn.trim() || BRANCH_CATEGORY_LABELS[brCategory].en,
      deskBn: brDeskEn.trim() || BRANCH_CATEGORY_LABELS[brCategory].en,
      mobile: brMobile.trim(),
      tnt: brTnt.trim(),
      email: brEmail.trim(),
    });
    setBrNameEn('');
    setBrDeskEn('');
    setBrMobile('');
    setBrTnt('');
    setBrEmail('');
  };

  const handleCsvFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setParsedRows(parseCsvAppointments(String(reader.result ?? ''), unitByCode));
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_APPT_CSV_CONTENT], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bgb-unit-appointments-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmImport = () => {
    const valid = parsedRows.filter((r) => r.valid);
    if (valid.length === 0) return;
    const imported: UnitAppointment[] = valid.map((row, idx) => ({
      id: `appt-csv-${Date.now()}-${idx}`,
      unitId: unitByCode[row.unitCode]?.id ?? units[0].id,
      titleEn: row.titleEn,
      titleBn: row.titleBn,
      shortCode: row.shortCode,
      rankEn: row.rankEn,
      rankBn: row.rankBn,
      seniorityOrder: getRankOrder(row.rankEn),
      mobile: row.mobile,
      intercom: row.intercom,
      email: row.email,
    }));
    onImportAppointments(imported);
    setParsedRows([]);
  };

  const tabs: Array<{ id: AdminSubTab; label: string; icon: React.ReactNode }> = [
    { id: 'unit', label: t.tabAddUnit, icon: <Building2 className="w-4 h-4" /> },
    {
      id: 'appointment',
      label: t.tabAddAppointment,
      icon: <UserPlus className="w-4 h-4" />,
    },
    { id: 'branch', label: t.tabAddBranch, icon: <Network className="w-4 h-4" /> },
    {
      id: 'transfers',
      label: t.tabTransfers,
      icon: <ArrowRightLeft className="w-4 h-4" />,
    },
    {
      id: 'import',
      label: t.tabBulkImport,
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
  ];

  const validCount = parsedRows.filter((r) => r.valid).length;

  return (
    <section className="space-y-5">
      <div className="bg-white border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t.adminPanelTitle}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">{t.adminPanelSub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onChangePin}
            className="h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-[#92400E] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Change PIN</span>
          </button>
          <button
            type="button"
            onClick={onResetDemo}
            className="h-9 px-3.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.resetDemo}</span>
          </button>
          <button
            type="button"
            onClick={onLockAdmin}
            className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Lock Admin</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto clean-scroll w-fit max-w-full">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubTab(item.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              subTab === item.id
                ? 'bg-[#064E3B] text-white shadow-xs'
                : 'text-slate-700 hover:text-slate-950'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6">
        {subTab === 'unit' && (
          <form onSubmit={handleSubmitUnit} className="space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitNameEn} *
                </label>
                <input
                  required
                  type="text"
                  value={unitNameEn}
                  onChange={(e) => setUnitNameEn(e.target.value)}
                  placeholder="e.g. Jaliapalong BOP"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitCode}
                </label>
                <input
                  type="text"
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  placeholder="e.g. BOP-JLP"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitCategory}
                </label>
                <select
                  value={unitCategory}
                  onChange={(e) => setUnitCategory(e.target.value as UnitCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  <option value="hq">{t.filterHq}</option>
                  <option value="field">{t.filterField}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitType}
                </label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value as UnitType)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {(Object.keys(UNIT_TYPE_LABELS) as UnitType[]).map((type) => (
                    <option key={type} value={type}>
                      {UNIT_TYPE_LABELS[type][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.parentUnit}
                </label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {lang === 'bn' ? u.nameBn : u.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.addressEn}
                </label>
                <input
                  type="text"
                  value={addressEn}
                  onChange={(e) => setAddressEn(e.target.value)}
                  placeholder="e.g. Teknaf, Cox's Bazar"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitPhone}
                </label>
                <input
                  type="text"
                  value={unitPhone}
                  onChange={(e) => setUnitPhone(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.unitTnt}
                </label>
                <input
                  type="text"
                  value={unitTnt}
                  onChange={(e) => setUnitTnt(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
            </div>

            {unitFormError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {unitFormError}
              </p>
            )}

            <LocationPickerSection
              lat={lat}
              lng={lng}
              hasMapsKey={hasMapsKey}
              quotaExceeded={quotaExceeded}
              compact
              onCoordsChange={(nextLat, nextLng) => {
                setLat(nextLat);
                setLng(nextLng);
                if (unitFormError) setUnitFormError(null);
              }}
              onSuggestedAddress={(suggested) => {
                if (!addressEn.trim()) setAddressEn(suggested);
              }}
            />

            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>{t.submitUnit}</span>
            </button>
          </form>
        )}

        {subTab === 'appointment' && (
          <form onSubmit={handleSubmitAppointment} className="space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.assignedUnit} *
                </label>
                <select
                  value={apptUnitId}
                  onChange={(e) => setApptUnitId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {lang === 'bn' ? u.nameBn : u.nameEn} ({u.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.apptTitleEn} *
                </label>
                <input
                  required
                  type="text"
                  value={apptTitleEn}
                  onChange={(e) => setApptTitleEn(e.target.value)}
                  placeholder="e.g. Intelligence Officer (IO)"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.apptShortCode}
                </label>
                <input
                  type="text"
                  value={apptShortCode}
                  onChange={(e) => setApptShortCode(e.target.value)}
                  placeholder="e.g. IO"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.rank}
                </label>
                <select
                  value={apptRankEn}
                  onChange={(e) => setApptRankEn(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {RANK_OPTIONS.map((r) => (
                    <option key={r.rankEn} value={r.rankEn}>
                      {lang === 'bn' ? r.rankBn : r.rankEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.officialMobile}
                </label>
                <input
                  type="text"
                  value={apptMobile}
                  onChange={(e) => setApptMobile(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.intercom}
                </label>
                <input
                  type="text"
                  value={apptIntercom}
                  onChange={(e) => setApptIntercom(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.email}
                </label>
                <input
                  type="email"
                  value={apptEmail}
                  onChange={(e) => setApptEmail(e.target.value)}
                  placeholder="desk@bgb.gov.bd"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.submitAppointment}</span>
            </button>
          </form>
        )}

        {subTab === 'branch' && (
          <form onSubmit={handleSubmitBranch} className="space-y-4 max-w-3xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.assignedUnit} *
                </label>
                <select
                  value={brUnitId}
                  onChange={(e) => setBrUnitId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {lang === 'bn' ? u.nameBn : u.nameEn} ({u.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.branchCategory}
                </label>
                <select
                  value={brCategory}
                  onChange={(e) => setBrCategory(e.target.value as BranchCategory)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
                >
                  {BRANCH_CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {BRANCH_CATEGORY_LABELS[cat][lang]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.branchNameEn} *
                </label>
                <input
                  required
                  type="text"
                  value={brNameEn}
                  onChange={(e) => setBrNameEn(e.target.value)}
                  placeholder="e.g. Ration & Store Desk"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.branchDeskEn}
                </label>
                <input
                  type="text"
                  value={brDeskEn}
                  onChange={(e) => setBrDeskEn(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.officialMobile}
                </label>
                <input
                  type="text"
                  value={brMobile}
                  onChange={(e) => setBrMobile(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.intercom}
                </label>
                <input
                  type="text"
                  value={brTnt}
                  onChange={(e) => setBrTnt(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono tabular-nums text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.email}
                </label>
                <input
                  type="email"
                  value={brEmail}
                  onChange={(e) => setBrEmail(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm focus:border-[#064E3B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Network className="w-4 h-4" />
              <span>{t.submitBranch}</span>
            </button>
          </form>
        )}

        {subTab === 'transfers' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <p className="text-xs text-slate-600">
                {lang === 'bn'
                  ? 'যেকোনো পদবী অন্য ইউনিটে স্থানান্তর করতে নিচে থেকে নির্বাচন করুন:'
                  : 'Select an appointment to reassign to another formation:'}
              </p>
              <select
                defaultValue=""
                onChange={(e) => {
                  const found = appointments.find((a) => a.id === e.target.value);
                  if (found) onOpenTransfer(found);
                  e.target.value = '';
                }}
                className="h-9 px-3 rounded-lg border border-amber-300 bg-amber-50 text-xs font-medium text-slate-900 focus:outline-none"
              >
                <option value="" disabled>
                  + {t.transferModalTitle}
                </option>
                {appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {unitById[a.unitId]?.code ?? ''} —{' '}
                    {lang === 'bn' ? a.titleBn : a.titleEn}
                  </option>
                ))}
              </select>
            </div>

            {transfers.length === 0 ? (
              <div className="py-10 text-center">
                <ArrowRightLeft className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-800">
                  {t.noTransfersYet}
                </h3>
                <p className="text-xs text-slate-500 mt-1">{t.noTransfersDesc}</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {transfers.map((tr) => (
                  <div
                    key={tr.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs bg-white"
                  >
                    <div>
                      <div className="font-semibold text-slate-900 text-sm">
                        {lang === 'bn' ? tr.officerNameBn : tr.officerNameEn}
                      </div>
                      <div className="text-slate-600 mt-1">
                        {getUnitName(unitById[tr.fromUnitId], lang)}{' '}
                        <span className="text-slate-400 mx-1">→</span>{' '}
                        <strong className="text-[#064E3B]">
                          {getUnitName(unitById[tr.toUnitId], lang)}
                        </strong>
                      </div>
                    </div>
                    <div className="font-mono tabular-nums text-slate-500 sm:text-right">
                      <div>{tr.orderRef}</div>
                      <div>{tr.effectiveDate}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {subTab === 'import' && (
          <div className="space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {t.bulkTitle}
              </h3>
              <p className="text-xs text-slate-600 mt-1">{t.bulkDesc}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-10 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{t.uploadCsv}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setParsedRows(
                    parseCsvAppointments(SAMPLE_APPT_CSV_CONTENT, unitByCode)
                  )
                }
                className="h-10 px-4 rounded-lg bg-amber-50 hover:bg-amber-100 text-[#B45309] border border-amber-200 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{t.loadSampleBatch}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t.downloadTemplate}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  handleCsvFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            {parsedRows.length > 0 && (
              <div className="space-y-3">
                <div className="overflow-x-auto clean-scroll border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse min-w-[680px] text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">{t.unitCode}</th>
                        <th className="py-2.5 px-3">{t.appointment}</th>
                        <th className="py-2.5 px-3">{t.rank}</th>
                        <th className="py-2.5 px-3">{t.officialMobile}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.map((row, idx) => (
                        <tr key={`${row.unitCode}-${row.shortCode}-${idx}`}>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            {row.valid ? (
                              <span className="inline-flex items-center gap-1 text-[#064E3B] font-medium">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Valid
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 text-red-600 font-medium"
                                title={row.error}
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                {row.error}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-mono">{row.unitCode}</td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">
                            {row.titleEn}
                          </td>
                          <td className="py-2.5 px-3">{row.rankEn}</td>
                          <td className="py-2.5 px-3 font-mono tabular-nums">
                            {row.mobile}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={validCount === 0}
                    onClick={handleConfirmImport}
                    className="h-9 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {t.confirmImport} ({validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setParsedRows([])}
                    className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                  >
                    {t.clearPreview}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
