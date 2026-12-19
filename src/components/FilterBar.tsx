import { LayoutGrid, List, RotateCcw, Search, X } from 'lucide-react';
import { RANK_OPTIONS, TEXT } from '../data/translations';
import type { Language, Unit, ViewMode } from '../types/directory';

export interface FilterState {
  search: string;
  category: 'all' | 'hq' | 'field';
  hqWingId: string;
  regionId: string;
  sectorId: string;
  battalionId: string;
  rankEn: string;
  unitType?: '' | 'region' | 'sector' | 'battalion' | 'bop';
}

interface FilterBarProps {
  lang: Language;
  filters: FilterState;
  units: Unit[];
  resultCount: number;
  viewMode: ViewMode;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

export function FilterBar({
  lang,
  filters,
  units,
  resultCount,
  viewMode,
  onChange,
  onReset,
  onChangeViewMode,
}: FilterBarProps) {
  const t = TEXT[lang];

  const hqWings = units.filter(
    (u) => u.category === 'hq' && u.type !== 'hq'
  );
  const regions = units.filter((u) => u.type === 'region');
  const sectors = units.filter(
    (u) =>
      u.type === 'sector' &&
      (!filters.regionId || u.regionId === filters.regionId || u.parentId === filters.regionId)
  );
  const battalions = units.filter(
    (u) =>
      u.type === 'battalion' &&
      (!filters.regionId || u.regionId === filters.regionId) &&
      (!filters.sectorId || u.sectorId === filters.sectorId || u.parentId === filters.sectorId)
  );

  const hasActiveFilter =
    Boolean(filters.search) ||
    filters.category !== 'all' ||
    Boolean(filters.hqWingId) ||
    Boolean(filters.regionId) ||
    Boolean(filters.sectorId) ||
    Boolean(filters.battalionId) ||
    Boolean(filters.rankEn) ||
    Boolean(filters.unitType);

  const handleCategoryChange = (category: 'all' | 'hq' | 'field') => {
    onChange({
      ...filters,
      category,
      hqWingId: category === 'field' ? '' : filters.hqWingId,
      regionId: category === 'hq' ? '' : filters.regionId,
      sectorId: category === 'hq' ? '' : filters.sectorId,
      battalionId: category === 'hq' ? '' : filters.battalionId,
      unitType: category === 'hq' ? '' : filters.unitType,
    });
  };

  const handleRegionChange = (regionId: string) => {
    onChange({
      ...filters,
      category: regionId ? 'field' : filters.category,
      hqWingId: regionId ? '' : filters.hqWingId,
      regionId,
      sectorId: '',
      battalionId: '',
    });
  };

  const handleSectorChange = (sectorId: string) => {
    onChange({
      ...filters,
      category: sectorId ? 'field' : filters.category,
      hqWingId: sectorId ? '' : filters.hqWingId,
      sectorId,
      battalionId: '',
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3.5">
      {/* Row 1: Search & Category Segmented Control */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder={t.searchPlaceholder}
            className="w-full h-11 pl-10 pr-9 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-[#064E3B] focus:ring-2 focus:ring-[#064E3B]/15 outline-none text-sm text-slate-900 placeholder:text-slate-400 transition-colors"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start lg:self-auto">
          {(
            [
              { id: 'all', label: t.filterAll },
              { id: 'hq', label: t.filterHq },
              { id: 'field', label: t.filterField },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleCategoryChange(opt.id)}
              className={`px-3 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                filters.category === opt.id
                  ? 'bg-[#064E3B] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Row 2: Cascading Organizational Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {/* HQ Wing */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            {t.filterWing}
          </label>
          <select
            value={filters.hqWingId}
            disabled={filters.category === 'field'}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value ? 'hq' : filters.category,
                hqWingId: e.target.value,
                regionId: e.target.value ? '' : filters.regionId,
                sectorId: e.target.value ? '' : filters.sectorId,
                battalionId: e.target.value ? '' : filters.battalionId,
              })
            }
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#064E3B] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
          >
            <option value="">{t.allWings}</option>
            {hqWings.map((w) => (
              <option key={w.id} value={w.id}>
                {lang === 'bn' ? w.nameBn : w.nameEn}
              </option>
            ))}
          </select>
        </div>

        {/* Region */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            {t.filterRegion}
          </label>
          <select
            value={filters.regionId}
            disabled={filters.category === 'hq'}
            onChange={(e) => handleRegionChange(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#064E3B] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
          >
            <option value="">{t.allRegions}</option>
            {regions.map((r) => (
              <option key={r.id} value={r.id}>
                {lang === 'bn' ? r.nameBn : r.nameEn}
              </option>
            ))}
          </select>
        </div>

        {/* Sector */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            {t.filterSector}
          </label>
          <select
            value={filters.sectorId}
            disabled={filters.category === 'hq'}
            onChange={(e) => handleSectorChange(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#064E3B] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
          >
            <option value="">{t.allSectors}</option>
            {sectors.map((s) => (
              <option key={s.id} value={s.id}>
                {lang === 'bn' ? s.nameBn : s.nameEn}
              </option>
            ))}
          </select>
        </div>

        {/* Battalion */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            {t.filterBattalion}
          </label>
          <select
            value={filters.battalionId}
            disabled={filters.category === 'hq'}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value ? 'field' : filters.category,
                battalionId: e.target.value,
              })
            }
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#064E3B] focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
          >
            <option value="">{t.allBattalions}</option>
            {battalions.map((b) => (
              <option key={b.id} value={b.id}>
                {lang === 'bn' ? b.nameBn : b.nameEn}
              </option>
            ))}
          </select>
        </div>

        {/* Rank */}
        <div>
          <label className="block text-[11px] font-medium text-slate-500 mb-1">
            {t.filterRank}
          </label>
          <select
            value={filters.rankEn}
            onChange={(e) => onChange({ ...filters, rankEn: e.target.value })}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:border-[#064E3B] focus:outline-none"
          >
            <option value="">{t.allRanks}</option>
            {RANK_OPTIONS.map((r) => (
              <option key={r.rankEn} value={r.rankEn}>
                {lang === 'bn' ? r.rankBn : r.rankEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 3: Count, Reset, and View Mode */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
          <span>
            <strong className="font-semibold text-slate-900">{resultCount}</strong>{' '}
            {t.unitsCount}
          </span>
          {filters.unitType && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, unitType: '' })}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#ECFDF5] border border-[#064E3B]/20 text-[#064E3B] font-medium cursor-pointer"
            >
              <span className="capitalize">Level: {filters.unitType}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-[#064E3B] hover:underline font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t.resetFilters}</span>
            </button>
          )}
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200/70">
          <button
            type="button"
            onClick={() => onChangeViewMode('grid')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>{t.gridView}</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('table')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'table'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>{t.tableView}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
