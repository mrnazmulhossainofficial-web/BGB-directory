import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crosshair,
  GraduationCap,
  Landmark,
  Minus,
  Network,
  Plus,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import type { Unit, UnitCategory, UnitType } from '../types/directory';
import { ModalOverlay } from './ModalOverlay';

export interface DirectoryFilterRequest {
  category: 'all' | 'hq' | 'field';
  hqWingId?: string;
  regionId?: string;
  sectorId?: string;
  battalionId?: string;
  unitType?: '' | 'region' | 'sector' | 'battalion' | 'bop';
}

type ActiveBranch = 'field' | 'hq_wings' | 'training' | null;

interface AddUnitPreset {
  heading: string;
  category: UnitCategory;
  type: UnitType;
  parentId: string;
  idPrefix?: string;
}

interface ChainOfCommandProps {
  units: Unit[];
  unitById: Record<string, Unit>;
  adminMode: boolean;
  onOpenUnitDetails: (unitId: string) => void;
  onFilterInDirectory: (request: DirectoryFilterRequest) => void;
  onAddUnit: (unit: Unit) => void;
  onDeleteUnit: (unitId: string) => void;
}

const TRAINING_UNIT_IDS = new Set(['hq-bgtcc', 'hq-hospital']);
const ROOT_HQ_ID = 'hq-pilkhana';
const DIRECT_BATTALIONS_KEY = '__direct__';

const REGION_DISPLAY: Record<string, { en: string; bn: string }> = {
  'reg-nw': { en: 'North-West Region (Rangpur)', bn: 'উত্তর-পশ্চিম রিজিয়ন (রংপুর)' },
  'reg-sw': { en: 'South-West Region (Jashore)', bn: 'দক্ষিণ-পশ্চিম রিজিয়ন (যশোর)' },
  'reg-ne': { en: 'North-East Region (Sarail)', bn: 'উত্তর-পূর্ব রিজিয়ন (সরাইল)' },
  'reg-se': { en: 'South-East Region (Chattogram)', bn: 'দক্ষিণ-পূর্ব রিজিয়ন (চট্টগ্রাম)' },
  'reg-coxbazar': { en: "Cox's Bazar Region (Cox's Bazar)", bn: 'কক্সবাজার রিজিয়ন (কক্সবাজার)' },
};

const SECTOR_BN_NAMES: Record<string, string> = {
  'sec-dhaka': 'ঢাকা সেক্টর',
  'sec-rangpur': 'রংপুর সেক্টর',
  'sec-dinajpur': 'দিনাজপুর সেক্টর',
  'sec-thakurgaon': 'ঠাকুরগাঁও সেক্টর',
  'sec-rajshahi': 'রাজশাহী সেক্টর',
  'sec-kushtia': 'কুষ্টিয়া সেক্টর',
  'sec-khulna': 'খুলনা সেক্টর',
  'sec-cumilla': 'কুমিল্লা সেক্টর',
  'sec-srimangal': 'শ্রীমঙ্গল সেক্টর',
  'sec-sylhet': 'সিলেট সেক্টর',
  'sec-mymensingh': 'ময়মনসিংহ সেক্টর',
  'sec-khagrachari': 'খাগড়াছড়ি সেক্টর',
  'sec-guimara': 'গুইমারা সেক্টর',
  'sec-rangamati': 'রাঙ্গামাটি সেক্টর',
  'sec-bandarban': 'বান্দরবান সেক্টর',
  'sec-ramu': 'রামু সেক্টর',
};

const HQ_BN_NAMES: Record<string, string> = {
  'hq-dg': 'মহাপরিচালকের কার্যালয়',
  'hq-adg': 'অতিরিক্ত মহাপরিচালকের কার্যালয় (সদর)',
  'hq-ops': 'অপারেশন ও প্রশিক্ষণ শাখা',
  'hq-admin': 'প্রশাসন শাখা',
  'hq-intel': 'গোয়েন্দা পরিদপ্তর',
  'hq-log': 'লজিস্টিকস পরিদপ্তর',
  'hq-record': 'রেকর্ড উইং',
  'hq-med': 'মেডিকেল পরিদপ্তর',
  'hq-const': 'পূর্ত পরিদপ্তর',
  'hq-budget': 'বাজেট পরিদপ্তর',
  'hq-media': 'মিডিয়া পরিদপ্তর',
  'hq-welfare': 'কল্যাণ ও পেনশন শাখা',
  'hq-bgtcc': 'বর্ডার গার্ড ট্রেনিং সেন্টার অ্যান্ড কলেজ (BGTC&C)',
  'hq-hospital': 'বিজিবি হাসপাতাল ঢাকা',
};

function isTrainingUnit(unit: Unit): boolean {
  if (TRAINING_UNIT_IDS.has(unit.id)) return true;
  if (unit.id.startsWith('training-')) return true;
  if (unit.category !== 'hq') return false;
  if (unit.parentId && TRAINING_UNIT_IDS.has(unit.parentId)) return true;
  const hay = `${unit.nameEn} ${unit.code}`.toLowerCase();
  return (
    (hay.includes('training') && !unit.id.includes('ops')) ||
    hay.includes('hospital') ||
    hay.includes('college') ||
    hay.includes('academy') ||
    hay.includes('bgtcc') ||
    hay.includes('bgtc&c') ||
    hay.includes('school') ||
    hay.includes('centre') ||
    hay.includes('center') ||
    hay.includes('dog squad') ||
    hay.includes('k-9') ||
    hay.includes('rtc') ||
    hay.includes('rifles training') ||
    hay.includes('specialized')
  );
}

function getRegionDisplay(region: Unit): { en: string; bn: string } {
  return (
    REGION_DISPLAY[region.id] ?? {
      en: region.nameEn,
      bn: region.nameBn || region.code,
    }
  );
}

function getSectorBn(sector: Unit): string {
  return SECTOR_BN_NAMES[sector.id] ?? '';
}

function getHqBn(unit: Unit): string {
  return HQ_BN_NAMES[unit.id] ?? '';
}

function itemCenterX(index: number, total: number): number {
  if (total <= 1) return 500;
  return ((index + 0.5) / total) * 1000;
}

/** Crisp SVG connector fanning from a single parent X coordinate to N evenly spaced children */
function DynamicBranchConnector({
  fromX,
  childCount,
  color,
  height = 56,
}: {
  fromX: number;
  childCount: number;
  color: string;
  height?: number;
}) {
  if (childCount <= 0) return null;
  const midY = Math.round(height * 0.44);
  const arrowTipY = height - 2;
  const arrowBaseY = arrowTipY - 11;
  const xs = Array.from({ length: childCount }, (_, i) =>
    itemCenterX(i, childCount)
  );
  const busLeft = Math.min(fromX, ...xs);
  const busRight = Math.max(fromX, ...xs);

  return (
    <div className="w-full" aria-hidden="true">
      <svg
        viewBox={`0 0 1000 ${height}`}
        className="w-full overflow-visible"
        style={{ height: `${height}px` }}
        preserveAspectRatio="none"
      >
        <line
          x1={fromX}
          y1={0}
          x2={fromX}
          y2={midY}
          stroke={color}
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
        />
        {childCount > 1 || Math.abs(xs[0] - fromX) > 2 ? (
          <line
            x1={busLeft}
            y1={midY}
            x2={busRight}
            y2={midY}
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ) : null}
        {xs.map((x, idx) => (
          <g key={idx}>
            <line
              x1={x}
              y1={midY}
              x2={x}
              y2={arrowBaseY + 2}
              stroke={color}
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
            <polygon
              points={`${x - 6},${arrowBaseY} ${x + 6},${arrowBaseY} ${x},${arrowTipY}`}
              fill={color}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}

/** Compact Admin Mode Add/Delete icon buttons mounted inside any tree node */
function NodeAdminActions({
  onAdd,
  onDelete,
  addTitle,
  deleteTitle,
  dark = false,
}: {
  onAdd?: () => void;
  onDelete?: () => void;
  addTitle?: string;
  deleteTitle?: string;
  dark?: boolean;
}) {
  if (!onAdd && !onDelete) return null;

  const baseAdd = dark
    ? 'bg-white/20 hover:bg-[#F59E0B] text-white hover:text-slate-950 border-white/25'
    : 'bg-white hover:bg-emerald-50 text-[#064E3B] border-emerald-200';
  const baseDel = dark
    ? 'bg-white/20 hover:bg-[#DC2626] text-white border-white/25'
    : 'bg-white hover:bg-red-50 text-red-600 border-red-200';

  return (
    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-10">
      {onAdd && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onAdd();
          }}
          className={`w-6 h-6 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${baseAdd}`}
          title={addTitle ?? 'Add Sub-Unit'}
          aria-label={addTitle ?? 'Add Sub-Unit'}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className={`w-6 h-6 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${baseDel}`}
          title={deleteTitle ?? 'Delete Unit'}
          aria-label={deleteTitle ?? 'Delete Unit'}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

function AddUnitInPlaceModal({
  preset,
  units,
  unitById,
  onClose,
  onSave,
}: {
  preset: AddUnitPreset | null;
  units: Unit[];
  unitById: Record<string, Unit>;
  onClose: () => void;
  onSave: (unit: Unit) => void;
}) {
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<UnitCategory>('field');
  const [type, setType] = useState<UnitType>('battalion');
  const [parentId, setParentId] = useState(ROOT_HQ_ID);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preset) {
      setNameEn('');
      setCode('');
      setCategory(preset.category);
      setType(preset.type);
      setParentId(preset.parentId);
      setError('');
    }
  }, [preset]);

  if (!preset) return null;

  const parentOptions = units.filter((u) =>
    category === 'hq'
      ? u.category === 'hq'
      : u.id === ROOT_HQ_ID ||
        u.type === 'region' ||
        u.type === 'sector' ||
        u.type === 'battalion'
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = nameEn.trim();
    if (!trimmedName) {
      setError('Unit name is required.');
      return;
    }

    const parent = unitById[parentId];
    const prefix = preset.idPrefix ?? type;
    const unitId = `${prefix}-${Date.now()}`;
    const resolvedRegionId =
      type === 'region'
        ? unitId
        : parent?.type === 'region'
        ? parent.id
        : parent?.regionId ?? null;
    const resolvedSectorId =
      type === 'sector'
        ? unitId
        : parent?.type === 'sector'
        ? parent.id
        : parent?.sectorId ?? null;
    const resolvedBattalionId =
      type === 'battalion'
        ? unitId
        : parent?.type === 'battalion'
        ? parent.id
        : parent?.battalionId ?? null;

    const generatedCode =
      code.trim() ||
      trimmedName
        .split(/\s+/)
        .slice(0, 3)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') ||
      type.toUpperCase();

    onSave({
      id: unitId,
      code: generatedCode,
      nameEn: trimmedName,
      nameBn: trimmedName,
      category,
      type,
      parentId: parentId || ROOT_HQ_ID,
      regionId: category === 'field' ? resolvedRegionId : null,
      sectorId: category === 'field' ? resolvedSectorId : null,
      battalionId: category === 'field' ? resolvedBattalionId : null,
      lat: null,
      lng: null,
      addressEn: '',
      addressBn: '',
      phone: '',
      tnt: '',
      email: '',
    });
    onClose();
  };

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="chain-add-unit-title"
      paddingClass="p-3 sm:p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#064E3B] text-white flex items-start justify-between gap-3">
          <h2 id="chain-add-unit-title" className="text-base font-bold leading-tight">
            {preset.heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Unit Name *
            </label>
            <input
              type="text"
              autoFocus
              value={nameEn}
              onChange={(e) => {
                setNameEn(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., 65 BGB / Rifles Training Centre"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-[#064E3B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., 65 BGB"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:border-[#064E3B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as UnitCategory;
                  setCategory(nextCat);
                  if (nextCat === 'hq' && !type.startsWith('hq_')) {
                    setType('hq_directorate');
                    setParentId(ROOT_HQ_ID);
                  } else if (nextCat === 'field' && type.startsWith('hq')) {
                    setType('battalion');
                  }
                }}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
              >
                <option value="hq">BGB Headquarters</option>
                <option value="field">Field Formation</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Unit Level
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as UnitType)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
              >
                {category === 'hq' ? (
                  <>
                    <option value="hq_directorate">Directorate</option>
                    <option value="hq_wing">HQ Wing / Training</option>
                    <option value="hq_branch">HQ Branch</option>
                  </>
                ) : (
                  <>
                    <option value="region">Region HQ</option>
                    <option value="sector">Sector HQ</option>
                    <option value="battalion">Battalion</option>
                    <option value="bop">Border Outpost (BOP)</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Parent Command
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm focus:border-[#064E3B] focus:outline-none"
              >
                {parentOptions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Unit</span>
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}

function DeleteUnitConfirmModal({
  unit,
  childCount,
  onClose,
  onConfirm,
}: {
  unit: Unit | null;
  childCount: number;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!unit) return null;

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="chain-delete-unit-title"
      paddingClass="p-3 sm:p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-red-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#DC2626] text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div>
              <h2 id="chain-delete-unit-title" className="text-base font-bold leading-tight">
                Delete Unit?
              </h2>
              <p className="text-xs text-red-100 mt-0.5">{unit.code}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            Remove <strong className="text-slate-900">{unit.nameEn}</strong> from the Chain of Command and directory?
          </p>
          {childCount > 0 && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs text-amber-950">
              {childCount} subordinate {childCount === 1 ? 'unit' : 'units'} will be reassigned under direct HQ command.
            </div>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="h-10 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Unit</span>
            </button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

export function ChainOfCommand({
  units,
  unitById,
  adminMode,
  onOpenUnitDetails,
  onFilterInDirectory,
  onAddUnit,
  onDeleteUnit,
}: ChainOfCommandProps) {
  const [activeBranch, setActiveBranch] = useState<ActiveBranch>('field');
  const [activeRegionId, setActiveRegionId] = useState<string | null>(null);
  const [activeSectorId, setActiveSectorId] = useState<string | null>(null);

  const [addPreset, setAddPreset] = useState<AddUnitPreset | null>(null);
  const [pendingDeleteUnit, setPendingDeleteUnit] = useState<Unit | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false,
  });

  const structure = useMemo(() => {
    const regions = units.filter((u) => u.type === 'region');
    const sectors = units.filter((u) => u.type === 'sector');
    const battalions = units.filter((u) => u.type === 'battalion');
    const bops = units.filter((u) => u.type === 'bop');

    const trainingUnits = units.filter((u) => isTrainingUnit(u));
    const trainingIds = new Set(trainingUnits.map((u) => u.id));

    // Include ALL HQ Directorates, Branches, and Wings (including DG & ADG offices)
    const hqDirectoratesAndWings = units.filter(
      (u) =>
        u.category === 'hq' &&
        u.id !== ROOT_HQ_ID &&
        !trainingIds.has(u.id)
    );

    return {
      regions,
      sectors,
      battalions,
      bops,
      trainingUnits,
      hqDirectoratesAndWings,
    };
  }, [units]);

  useEffect(() => {
    if (activeRegionId && !structure.regions.some((r) => r.id === activeRegionId)) {
      setActiveRegionId(null);
      setActiveSectorId(null);
    }
  }, [activeRegionId, structure.regions]);

  useEffect(() => {
    if (
      activeSectorId &&
      activeSectorId !== DIRECT_BATTALIONS_KEY &&
      !structure.sectors.some((s) => s.id === activeSectorId)
    ) {
      setActiveSectorId(null);
    }
  }, [activeSectorId, structure.sectors]);

  const activeRegionIndex = activeRegionId
    ? structure.regions.findIndex((r) => r.id === activeRegionId)
    : -1;
  const activeRegion =
    activeRegionIndex >= 0 ? structure.regions[activeRegionIndex] : null;

  const level3Nodes = useMemo(() => {
    if (!activeRegion)
      return [] as Array<
        | { kind: 'sector'; id: string; unit: Unit; unitCount: number }
        | { kind: 'direct'; id: string; unitCount: number }
      >;

    const regionSectors = structure.sectors.filter(
      (s) => s.regionId === activeRegion.id || s.parentId === activeRegion.id
    );
    const directBattalions = structure.battalions.filter(
      (b) => b.regionId === activeRegion.id && !b.sectorId
    );

    const nodes: Array<
      | { kind: 'sector'; id: string; unit: Unit; unitCount: number }
      | { kind: 'direct'; id: string; unitCount: number }
    > = regionSectors.map((sec) => ({
      kind: 'sector',
      id: sec.id,
      unit: sec,
      unitCount: structure.battalions.filter(
        (b) => b.sectorId === sec.id || b.parentId === sec.id
      ).length,
    }));

    if (directBattalions.length > 0) {
      nodes.push({
        kind: 'direct',
        id: DIRECT_BATTALIONS_KEY,
        unitCount: directBattalions.length,
      });
    }

    return nodes;
  }, [activeRegion, structure.sectors, structure.battalions]);

  const activeLevel3Index = activeSectorId
    ? level3Nodes.findIndex((n) => n.id === activeSectorId)
    : -1;
  const activeLevel3Node =
    activeLevel3Index >= 0 ? level3Nodes[activeLevel3Index] : null;

  const level4Battalions = useMemo(() => {
    if (!activeRegion || !activeLevel3Node) return [];
    if (activeLevel3Node.kind === 'direct') {
      return structure.battalions.filter(
        (b) => b.regionId === activeRegion.id && !b.sectorId
      );
    }
    return structure.battalions.filter(
      (b) =>
        b.sectorId === activeLevel3Node.id || b.parentId === activeLevel3Node.id
    );
  }, [activeRegion, activeLevel3Node, structure.battalions]);

  const childCountByUnitId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of units) {
      if (u.parentId) counts[u.parentId] = (counts[u.parentId] ?? 0) + 1;
    }
    return counts;
  }, [units]);

  const bopCountByBattalionId = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const bop of structure.bops) {
      const key = bop.battalionId || bop.parentId;
      if (key) counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [structure.bops]);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) ds.moved = true;
    el.scrollLeft = ds.scrollLeft - dx;
    el.scrollTop = ds.scrollTop - dy;
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const guardClick = (e: MouseEvent, action: () => void) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.moved = false;
      return;
    }
    action();
  };

  const toggleBranch = (branch: Exclude<ActiveBranch, null>) => {
    setActiveBranch((prev) => {
      if (prev === branch) {
        setActiveRegionId(null);
        setActiveSectorId(null);
        return null;
      }
      setActiveRegionId(null);
      setActiveSectorId(null);
      return branch;
    });
  };

  const handleClickRegion = (regionId: string) => {
    if (activeRegionId === regionId) {
      setActiveRegionId(null);
      setActiveSectorId(null);
    } else {
      setActiveRegionId(regionId);
      setActiveSectorId(null);
    }
  };

  const handleClickSector = (nodeId: string) => {
    setActiveSectorId((prev) => (prev === nodeId ? null : nodeId));
  };

  const handleCollapseAll = () => {
    setActiveSectorId(null);
    setActiveRegionId(null);
    setActiveBranch(null);
  };

  const regionCols = Math.max(1, structure.regions.length);
  const sectorCols = Math.max(1, Math.min(level3Nodes.length, 5));
  const battalionCols = Math.max(1, Math.min(level4Battalions.length, 5));
  const sectorRows = Math.ceil(level3Nodes.length / sectorCols);
  const sectorConnectorCount = Math.min(level3Nodes.length, sectorCols);
  const battalionConnectorCount = Math.min(level4Battalions.length, battalionCols);
  const activeSectorColIndex =
    activeLevel3Index >= 0 ? activeLevel3Index % sectorCols : 0;
  const sectorConnectorFromX =
    sectorRows === 1
      ? itemCenterX(activeSectorColIndex, sectorConnectorCount)
      : 500;

  const hqCols = Math.max(1, Math.min(structure.hqDirectoratesAndWings.length, 4));
  const trainingCols = Math.max(1, Math.min(structure.trainingUnits.length, 4));

  return (
    <section className="space-y-4">
      {/* Header & Live Drill-Down Breadcrumb */}
      <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#064E3B] inline-flex items-center justify-center shrink-0">
              <Network className="w-4 h-4" />
            </span>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
              Chain of Command
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
            <button
              type="button"
              onClick={handleCollapseAll}
              className="hover:text-[#064E3B] font-medium cursor-pointer"
            >
              BGB HQ
            </button>
            {activeBranch === 'field' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => {
                    setActiveRegionId(null);
                    setActiveSectorId(null);
                  }}
                  className={`cursor-pointer ${
                    activeRegion ? 'hover:text-[#1D4ED8]' : 'font-semibold text-[#1D4ED8]'
                  }`}
                >
                  Field Formations
                </button>
              </>
            )}
            {activeBranch === 'hq_wings' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-[#0E7490]">
                  HQ Directorates & Wings
                </span>
              </>
            )}
            {activeBranch === 'training' && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-[#B45309]">
                  Training & Specialized Institutions
                </span>
              </>
            )}
            {activeRegion && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setActiveSectorId(null)}
                  className={`cursor-pointer ${
                    activeLevel3Node
                      ? 'hover:text-[#4338CA]'
                      : 'font-semibold text-[#4338CA]'
                  }`}
                >
                  {getRegionDisplay(activeRegion).en}
                </button>
              </>
            )}
            {activeLevel3Node && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-semibold text-[#DC2626]">
                  {activeLevel3Node.kind === 'direct'
                    ? 'Direct Battalions'
                    : activeLevel3Node.unit.nameEn}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeBranch && (
            <button
              type="button"
              onClick={handleCollapseAll}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Minus className="w-3.5 h-3.5" />
              <span>Collapse All</span>
            </button>
          )}
        </div>
      </div>

      {/* Smooth Horizontal & Vertical Scrollable Tree Container */}
      <div
        ref={scrollContainerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="bg-white border border-slate-200 rounded-2xl overflow-x-auto overflow-y-auto touch-pan-x touch-pan-y cursor-grab active:cursor-grabbing max-h-[78vh] clean-scroll select-none"
      >
        <div className="min-w-[960px] max-w-[1220px] mx-auto px-6 py-8">
          {/* LEVEL 1: BGB HEADQUARTERS */}
          <div className="flex justify-center">
            <div className="relative w-full max-w-[520px]">
              <button
                type="button"
                onClick={(e) =>
                  guardClick(e, () => onFilterInDirectory({ category: 'hq' }))
                }
                className="w-full rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#04392B] hover:from-[#04392B] hover:to-[#064E3B] border-2 border-[#F59E0B] text-white px-6 py-5 shadow-md transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer text-center"
              >
                <div className="inline-flex items-center justify-center gap-2 text-[#FCD34D] mb-1">
                  <Shield className="w-5 h-5" />
                  <span className="font-mono tabular-nums text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-md">
                    {units.length} Units
                  </span>
                </div>
                <div className="text-xl font-bold tracking-tight">
                  BGB Headquarters
                </div>
                <div className="text-sm text-emerald-100 mt-0.5 font-medium">
                  সদর দপ্তর, পিলখানা
                </div>
              </button>

              {adminMode && (
                <NodeAdminActions
                  dark
                  onAdd={() =>
                    setAddPreset({
                      heading: 'Add Unit under BGB HQ',
                      category: 'hq',
                      type: 'hq_directorate',
                      parentId: ROOT_HQ_ID,
                    })
                  }
                  addTitle="Add sub-unit under BGB Headquarters"
                />
              )}
            </div>
          </div>

          {/* Connector: Level 1 -> Level 2 (3 Branches) */}
          <div className="w-full" aria-hidden="true">
            <svg viewBox="0 0 1000 66" className="w-full h-[66px] overflow-visible">
              <line x1="500" y1="0" x2="500" y2="28" stroke="#064E3B" strokeWidth="3.5" />
              <line x1="166" y1="28" x2="834" y2="28" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
              <line x1="166" y1="28" x2="166" y2="54" stroke="#1D4ED8" strokeWidth="3.5" />
              <polygon points="157,50 175,50 166,64" fill="#1D4ED8" />
              <line x1="500" y1="28" x2="500" y2="54" stroke="#0E7490" strokeWidth="3.5" />
              <polygon points="491,50 509,50 500,64" fill="#0E7490" />
              <line x1="834" y1="28" x2="834" y2="54" stroke="#B45309" strokeWidth="3.5" />
              <polygon points="825,50 843,50 834,64" fill="#B45309" />
            </svg>
          </div>

          {/* LEVEL 2: THREE INTERACTIVE EXPAND/COLLAPSE BRANCHES */}
          <div className="grid grid-cols-3 gap-6 items-stretch">
            {/* Branch 1: Field Formations */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => guardClick(e, () => toggleBranch('field'))}
                aria-expanded={activeBranch === 'field'}
                className={`w-full h-full rounded-2xl bg-gradient-to-br from-[#1E40AF] to-[#1D4ED8] hover:from-[#1E3A8A] hover:to-[#1E40AF] text-white p-5 shadow-sm text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                  activeBranch === 'field'
                    ? 'ring-3 ring-blue-300 border border-white/60'
                    : 'border border-blue-400/40'
                }`}
              >
                <div className="inline-flex items-center justify-center gap-2 text-blue-100">
                  <Landmark className="w-4 h-4" />
                  <span className="font-mono tabular-nums text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-md">
                    {structure.regions.length} Regions
                  </span>
                </div>
                <div className="text-base font-bold leading-snug">
                  Field Formations
                </div>
                <div className="text-sm text-blue-100 font-medium">
                  মাঠ পর্যায়ের ফরমেশন
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold bg-white/18 px-2.5 py-1 rounded-md text-white">
                  {activeBranch === 'field' ? (
                    <>
                      <span>Collapse</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Expand</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </div>
              </button>

              {adminMode && (
                <NodeAdminActions
                  dark
                  onAdd={() =>
                    setAddPreset({
                      heading: 'Add Regional Headquarters',
                      category: 'field',
                      type: 'region',
                      parentId: ROOT_HQ_ID,
                    })
                  }
                  addTitle="Add Region HQ"
                />
              )}
            </div>

            {/* Branch 2: HQ Directorates & Wings */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => guardClick(e, () => toggleBranch('hq_wings'))}
                aria-expanded={activeBranch === 'hq_wings'}
                className={`w-full h-full rounded-2xl bg-gradient-to-br from-[#0E7490] to-[#0891B2] hover:from-[#155E75] hover:to-[#0E7490] text-white p-5 shadow-sm text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                  activeBranch === 'hq_wings'
                    ? 'ring-3 ring-cyan-300 border border-white/60'
                    : 'border border-cyan-300/40'
                }`}
              >
                <div className="inline-flex items-center justify-center gap-2 text-cyan-100">
                  <Building2 className="w-4 h-4" />
                  <span className="font-mono tabular-nums text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-md">
                    {structure.hqDirectoratesAndWings.length} Units
                  </span>
                </div>
                <div className="text-base font-bold leading-snug">
                  HQ Directorates & Wings
                </div>
                <div className="text-sm text-cyan-50 font-medium">
                  সদর দপ্তর পরিদপ্তর ও উইং
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold bg-white/18 px-2.5 py-1 rounded-md text-white">
                  {activeBranch === 'hq_wings' ? (
                    <>
                      <span>Collapse</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Expand</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </div>
              </button>

              {adminMode && (
                <NodeAdminActions
                  dark
                  onAdd={() =>
                    setAddPreset({
                      heading: 'Add HQ Directorate / Wing',
                      category: 'hq',
                      type: 'hq_directorate',
                      parentId: ROOT_HQ_ID,
                    })
                  }
                  addTitle="Add HQ Directorate or Wing"
                />
              )}
            </div>

            {/* Branch 3: Training & Specialized Institutions */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => guardClick(e, () => toggleBranch('training'))}
                aria-expanded={activeBranch === 'training'}
                className={`w-full h-full rounded-2xl bg-gradient-to-br from-[#B45309] to-[#D97706] hover:from-[#92400E] hover:to-[#B45309] text-white p-5 shadow-sm text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 ${
                  activeBranch === 'training'
                    ? 'ring-3 ring-amber-300 border border-white/60'
                    : 'border border-amber-300/40'
                }`}
              >
                <div className="inline-flex items-center justify-center gap-2 text-amber-100">
                  <GraduationCap className="w-4 h-4" />
                  <span className="font-mono tabular-nums text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-md">
                    {structure.trainingUnits.length} Units
                  </span>
                </div>
                <div className="text-base font-bold leading-snug">
                  Training & Specialized Institutions
                </div>
                <div className="text-sm text-amber-50 font-medium">
                  প্রশিক্ষণ ও বিশেষায়িত প্রতিষ্ঠান
                </div>
                <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold bg-white/18 px-2.5 py-1 rounded-md text-white">
                  {activeBranch === 'training' ? (
                    <>
                      <span>Collapse</span>
                      <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <span>Expand</span>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </div>
              </button>

              {adminMode && (
                <NodeAdminActions
                  dark
                  onAdd={() =>
                    setAddPreset({
                      heading: 'Add Training / Specialized Institution',
                      category: 'hq',
                      type: 'hq_wing',
                      parentId: ROOT_HQ_ID,
                      idPrefix: 'training',
                    })
                  }
                  addTitle="Add Training or Specialized Institution"
                />
              )}
            </div>
          </div>

          {/* ============================================================== */}
          {/* BRANCH 2 EXPANDED: HQ DIRECTORATES, BRANCHES & WINGS (TEAL)    */}
          {/* ============================================================== */}
          {activeBranch === 'hq_wings' && (
            <div>
              <DynamicBranchConnector
                fromX={500}
                childCount={Math.min(structure.hqDirectoratesAndWings.length, hqCols)}
                color="#0E7490"
                height={60}
              />

              <div
                className="grid gap-3.5"
                style={{
                  gridTemplateColumns: `repeat(${hqCols}, minmax(0, 1fr))`,
                }}
              >
                {structure.hqDirectoratesAndWings.map((unit) => {
                  const bnName = getHqBn(unit);
                  return (
                    <div key={unit.id} className="relative">
                      <button
                        type="button"
                        onClick={(e) =>
                          guardClick(e, () => onOpenUnitDetails(unit.id))
                        }
                        className="w-full h-full rounded-xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 hover:border-[#0E7490] px-3.5 py-4 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1"
                      >
                        <div className="text-xs font-bold text-[#155E75] leading-snug">
                          {unit.nameEn}
                        </div>
                        {bnName && (
                          <div className="text-xs font-medium text-cyan-800 leading-snug">
                            {bnName}
                          </div>
                        )}
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-700">
                          <span>Open Unit</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      </button>

                      {adminMode && (
                        <NodeAdminActions
                          onAdd={() =>
                            setAddPreset({
                              heading: `Add Sub-Unit under ${unit.code}`,
                              category: 'hq',
                              type: 'hq_branch',
                              parentId: unit.id,
                            })
                          }
                          onDelete={() => setPendingDeleteUnit(unit)}
                          addTitle={`Add sub-unit under ${unit.nameEn}`}
                          deleteTitle={`Delete ${unit.nameEn}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* BRANCH 3 EXPANDED: TRAINING & SPECIALIZED INSTITUTIONS (AMBER) */}
          {/* ============================================================== */}
          {activeBranch === 'training' && (
            <div>
              <DynamicBranchConnector
                fromX={834}
                childCount={Math.min(structure.trainingUnits.length, trainingCols)}
                color="#B45309"
                height={60}
              />

              <div
                className="grid gap-3.5"
                style={{
                  gridTemplateColumns: `repeat(${trainingCols}, minmax(0, 1fr))`,
                }}
              >
                {structure.trainingUnits.map((unit) => {
                  const bnName = getHqBn(unit);
                  return (
                    <div key={unit.id} className="relative">
                      <button
                        type="button"
                        onClick={(e) =>
                          guardClick(e, () => onOpenUnitDetails(unit.id))
                        }
                        className="w-full h-full rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 hover:border-[#B45309] px-4 py-4 text-center transition-colors cursor-pointer flex flex-col items-center justify-center gap-1"
                      >
                        <div className="text-sm font-bold text-[#78350F] leading-snug">
                          {unit.nameEn}
                        </div>
                        {bnName && (
                          <div className="text-xs font-medium text-amber-800 leading-snug">
                            {bnName}
                          </div>
                        )}
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                          <span>Open Unit</span>
                          <ChevronRight className="w-3 h-3" />
                        </div>
                      </button>

                      {adminMode && (
                        <NodeAdminActions
                          onAdd={() =>
                            setAddPreset({
                              heading: `Add Sub-Unit under ${unit.code}`,
                              category: 'hq',
                              type: 'hq_branch',
                              parentId: unit.id,
                              idPrefix: 'training',
                            })
                          }
                          onDelete={() => setPendingDeleteUnit(unit)}
                          addTitle={`Add sub-unit under ${unit.nameEn}`}
                          deleteTitle={`Delete ${unit.nameEn}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* BRANCH 1 EXPANDED: 5 REGIONAL HEADQUARTERS (BLUE)              */}
          {/* ============================================================== */}
          {activeBranch === 'field' && (
            <div>
              <DynamicBranchConnector
                fromX={166}
                childCount={structure.regions.length}
                color="#1D4ED8"
                height={60}
              />

              <div
                className="grid gap-3.5"
                style={{
                  gridTemplateColumns: `repeat(${regionCols}, minmax(0, 1fr))`,
                }}
              >
                {structure.regions.map((region) => {
                  const display = getRegionDisplay(region);
                  const isActive = activeRegionId === region.id;
                  const sectorCount = structure.sectors.filter(
                    (s) => s.regionId === region.id || s.parentId === region.id
                  ).length;

                  return (
                    <div key={region.id} className="relative">
                      <button
                        type="button"
                        onClick={(e) =>
                          guardClick(e, () => handleClickRegion(region.id))
                        }
                        aria-expanded={isActive}
                        className={`w-full h-full rounded-xl px-3.5 py-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          isActive
                            ? 'bg-[#1D4ED8] text-white border-2 border-[#1E3A8A] ring-3 ring-blue-200 shadow-md'
                            : 'bg-blue-50 text-[#1E3A8A] border border-blue-300 hover:bg-blue-100 hover:border-[#1D4ED8]'
                        }`}
                      >
                        <div className="text-xs font-bold leading-snug">
                          {display.en}
                        </div>
                        <div
                          className={`text-xs font-medium leading-snug ${
                            isActive ? 'text-blue-100' : 'text-blue-700'
                          }`}
                        >
                          {display.bn}
                        </div>
                        <div
                          className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-white text-blue-700 border border-blue-200'
                          }`}
                        >
                          <span className="tabular-nums">{sectorCount} Sectors</span>
                          {isActive ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </div>
                      </button>

                      {adminMode && (
                        <NodeAdminActions
                          dark={isActive}
                          onAdd={() =>
                            setAddPreset({
                              heading: `Add Sector under ${display.en}`,
                              category: 'field',
                              type: 'sector',
                              parentId: region.id,
                            })
                          }
                          onDelete={() => setPendingDeleteUnit(region)}
                          addTitle={`Add Sector under ${region.nameEn}`}
                          deleteTitle={`Delete ${region.nameEn}`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {!activeRegion && (
                <div className="mt-4 text-center text-xs text-blue-700/80 font-medium">
                  Click any Region above to expand its Sector Headquarters.
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* LEVEL 3: SECTORS UNDER ACTIVE REGION (PURPLE)                  */}
          {/* ============================================================== */}
          {activeBranch === 'field' && activeRegion && (
            <div>
              {level3Nodes.length > 0 ? (
                <>
                  <DynamicBranchConnector
                    fromX={itemCenterX(activeRegionIndex, structure.regions.length)}
                    childCount={sectorConnectorCount}
                    color="#4338CA"
                    height={60}
                  />

                  <div
                    className="grid gap-3.5"
                    style={{
                      gridTemplateColumns: `repeat(${sectorCols}, minmax(0, 1fr))`,
                    }}
                  >
                    {level3Nodes.map((node) => {
                      const isActive = activeSectorId === node.id;
                      const isDirect = node.kind === 'direct';
                      const title = isDirect ? 'Direct Units' : node.unit.nameEn;
                      const bnTitle = isDirect ? 'সরাসরি ব্যাটালিয়ন' : getSectorBn(node.unit);

                      return (
                        <div key={node.id} className="relative">
                          <button
                            type="button"
                            onClick={(e) =>
                              guardClick(e, () => handleClickSector(node.id))
                            }
                            aria-expanded={isActive}
                            className={`w-full h-full rounded-xl px-3.5 py-4 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                              isActive
                                ? 'bg-[#4338CA] text-white border-2 border-[#312E81] ring-3 ring-indigo-200 shadow-md'
                                : isDirect
                                ? 'bg-violet-50 text-[#4C1D95] border border-dashed border-violet-400 hover:bg-violet-100'
                                : 'bg-indigo-50 text-[#312E81] border border-indigo-300 hover:bg-indigo-100 hover:border-[#4338CA]'
                            }`}
                          >
                            <div className="text-sm font-bold leading-snug">
                              {title}
                            </div>
                            {bnTitle && (
                              <div
                                className={`text-xs font-medium ${
                                  isActive ? 'text-indigo-100' : 'text-indigo-700'
                                }`}
                              >
                                {bnTitle}
                              </div>
                            )}
                            <div
                              className={`mt-1 inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white text-indigo-700 border border-indigo-200'
                              }`}
                            >
                              <span className="tabular-nums">
                                {node.unitCount} {node.unitCount === 1 ? 'Unit' : 'Units'}
                              </span>
                              {isActive ? (
                                <ChevronUp className="w-3 h-3" />
                              ) : (
                                <ChevronDown className="w-3 h-3" />
                              )}
                            </div>
                          </button>

                          {adminMode && node.kind === 'sector' && (
                            <NodeAdminActions
                              dark={isActive}
                              onAdd={() =>
                                setAddPreset({
                                  heading: `Add Battalion / BOP under ${node.unit.nameEn}`,
                                  category: 'field',
                                  type: 'battalion',
                                  parentId: node.unit.id,
                                })
                              }
                              onDelete={() => setPendingDeleteUnit(node.unit)}
                              addTitle={`Add Battalion or BOP under ${node.unit.nameEn}`}
                              deleteTitle={`Delete ${node.unit.nameEn}`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!activeLevel3Node && (
                    <div className="mt-4 text-center text-xs text-indigo-700/80 font-medium">
                      Click any Sector above to expand its Battalions / Units.
                    </div>
                  )}
                </>
              ) : (
                <div className="mt-5 text-center rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 py-5 px-4 text-xs text-indigo-900">
                  No Sectors listed under this Region yet.
                </div>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* LEVEL 4: BATTALIONS UNDER ACTIVE SECTOR (SLATE/RED)            */}
          {/* ============================================================== */}
          {activeBranch === 'field' && activeRegion && activeLevel3Node && (
            <div>
              {level4Battalions.length > 0 ? (
                <>
                  <DynamicBranchConnector
                    fromX={sectorConnectorFromX}
                    childCount={battalionConnectorCount}
                    color="#DC2626"
                    height={60}
                  />

                  <div className="rounded-2xl bg-[#0F172A] border-2 border-[#DC2626]/70 p-5 shadow-md">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-red-400">
                        <Crosshair className="w-4 h-4 shrink-0" />
                        <span>
                          {activeLevel3Node.kind === 'direct'
                            ? `Direct Battalions under ${getRegionDisplay(activeRegion).en}`
                            : `${activeLevel3Node.unit.nameEn} · Battalions (${level4Battalions.length})`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) =>
                          guardClick(e, () =>
                            onFilterInDirectory({
                              category: 'field',
                              regionId: activeRegion.id,
                              sectorId:
                                activeLevel3Node.kind === 'sector'
                                  ? activeLevel3Node.id
                                  : undefined,
                              unitType: 'battalion',
                            })
                          )
                        }
                        className="text-[11px] font-semibold text-red-200 hover:text-white underline cursor-pointer whitespace-nowrap"
                      >
                        Filter in Directory
                      </button>
                    </div>

                    <div
                      className="grid gap-3"
                      style={{
                        gridTemplateColumns: `repeat(${battalionCols}, minmax(0, 1fr))`,
                      }}
                    >
                      {level4Battalions.map((bn) => {
                        const bopCount = bopCountByBattalionId[bn.id] ?? 0;
                        return (
                          <div key={bn.id} className="relative">
                            <button
                              type="button"
                              onClick={(e) =>
                                guardClick(e, () => onOpenUnitDetails(bn.id))
                              }
                              className="w-full h-full rounded-xl bg-white/10 hover:bg-[#DC2626] border border-white/20 hover:border-red-300 px-3.5 py-4 text-center text-white transition-colors cursor-pointer flex flex-col items-center justify-center gap-1"
                            >
                              <div className="text-xs font-bold text-red-300 font-mono tabular-nums">
                                {bn.code}
                              </div>
                              <div className="text-sm font-bold leading-snug">
                                {bn.nameEn}
                              </div>
                              {bopCount > 0 && (
                                <div className="text-[10px] font-mono tabular-nums text-amber-200">
                                  {bopCount} {bopCount === 1 ? 'BOP' : 'BOPs'}
                                </div>
                              )}
                              <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-slate-200">
                                <span>Open Unit</span>
                                <ChevronRight className="w-3 h-3" />
                              </div>
                            </button>

                            {adminMode && (
                              <NodeAdminActions
                                dark
                                onAdd={() =>
                                  setAddPreset({
                                    heading: `Add BOP under ${bn.code}`,
                                    category: 'field',
                                    type: 'bop',
                                    parentId: bn.id,
                                  })
                                }
                                onDelete={() => setPendingDeleteUnit(bn)}
                                addTitle={`Add BOP under ${bn.nameEn}`}
                                deleteTitle={`Delete ${bn.nameEn}`}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="mt-5 text-center rounded-xl border border-dashed border-red-300 bg-red-50/50 py-5 px-4 text-xs text-red-900">
                  No Battalions assigned under this Sector yet.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin Add Unit Modal */}
      <AddUnitInPlaceModal
        preset={addPreset}
        units={units}
        unitById={unitById}
        onClose={() => setAddPreset(null)}
        onSave={onAddUnit}
      />

      {/* Admin Delete Unit Confirmation Modal */}
      <DeleteUnitConfirmModal
        unit={pendingDeleteUnit}
        childCount={
          pendingDeleteUnit ? childCountByUnitId[pendingDeleteUnit.id] ?? 0 : 0
        }
        onClose={() => setPendingDeleteUnit(null)}
        onConfirm={() => {
          if (pendingDeleteUnit) {
            onDeleteUnit(pendingDeleteUnit.id);
            setPendingDeleteUnit(null);
          }
        }}
      />
    </section>
  );
}
