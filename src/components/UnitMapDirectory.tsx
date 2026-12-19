import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Phone, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { TEXT, UNIT_TYPE_LABELS } from '../data/translations';
import type { Language, Unit, UnitType } from '../types/directory';
import {
  formatCoords,
  formatPhoneHref,
  getGoogleMapsDirectionsUrl,
  hasPhoneNumber,
  hasValidCoords,
} from '../utils/formatters';

interface UnitMapDirectoryProps {
  units: Unit[];
  contactCountByUnit: Record<string, number>;
  lang: Language;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
  onOpenUnitModal: (unitId: string) => void;
}

function MapCameraController({
  selectedUnit,
}: {
  selectedUnit: Unit | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !hasValidCoords(selectedUnit)) return;
    map.panTo({ lat: selectedUnit.lat, lng: selectedUnit.lng });
    const targetZoom =
      selectedUnit.type === 'bop'
        ? 13
        : selectedUnit.type === 'battalion'
          ? 12
          : selectedUnit.type === 'sector'
            ? 10
            : 11;
    map.setZoom(targetZoom);
  }, [map, selectedUnit]);

  return null;
}

function LocatorMapCanvas({
  units,
  selectedUnit,
  contactCountByUnit,
  lang,
  quotaExceeded,
  onSelectUnit,
  onOpenUnitModal,
}: {
  units: Unit[];
  selectedUnit: Unit | null;
  contactCountByUnit: Record<string, number>;
  lang: Language;
  quotaExceeded: boolean;
  onSelectUnit: (unitId: string | null) => void;
  onOpenUnitModal: (unitId: string) => void;
}) {
  const status = useApiLoadingStatus();
  const t = TEXT[lang];

  if (
    quotaExceeded ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[520px] w-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-[#064E3B] mb-3" />
        <h3 className="text-base font-semibold text-slate-900">
          {t.mapFallbackTitle}
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-md">
          {t.mapFallbackDesc}
        </p>
        {selectedUnit && hasValidCoords(selectedUnit) && (
          <div className="mt-5 p-4 bg-white rounded-xl border border-slate-200 text-left w-full max-w-sm space-y-2">
            <div className="text-xs font-medium text-[#064E3B]">
              {UNIT_TYPE_LABELS[selectedUnit.type][lang]}
            </div>
            <div className="text-sm font-semibold text-slate-900">
              {selectedUnit.nameEn}
            </div>
            <div className="font-mono tabular-nums text-xs text-slate-600">
              {formatCoords(selectedUnit.lat, selectedUnit.lng)}
            </div>
            <a
              href={getGoogleMapsDirectionsUrl(selectedUnit.lat, selectedUnit.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 h-10 w-full rounded-lg bg-[#064E3B] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{t.directions}</span>
            </a>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-[520px] lg:h-[600px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <GoogleMap
        defaultCenter={{ lat: 23.685, lng: 90.3563 }}
        defaultZoom={7}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <MapCameraController selectedUnit={selectedUnit} />
        {units.filter(hasValidCoords).map((u) => {
          const isSelected = selectedUnit?.id === u.id;
          return (
            <AdvancedMarker
              key={u.id}
              position={{ lat: u.lat, lng: u.lng }}
              title={u.nameEn}
              onClick={() => onSelectUnit(u.id)}
              zIndex={isSelected ? 50 : u.type === 'hq' ? 40 : 10}
            >
              <Pin
                background={
                  isSelected
                    ? '#F59E0B'
                    : u.isControlRoom
                      ? '#DC2626'
                      : u.category === 'hq'
                        ? '#064E3B'
                        : '#0F766E'
                }
                borderColor={isSelected ? '#064E3B' : '#FFFFFF'}
                glyphColor={isSelected ? '#0F172A' : '#FFFFFF'}
                scale={isSelected ? 1.25 : 1}
              />
            </AdvancedMarker>
          );
        })}

        {selectedUnit && hasValidCoords(selectedUnit) && (
          <InfoWindow
            position={{ lat: selectedUnit.lat, lng: selectedUnit.lng }}
            pixelOffset={[0, -38]}
            maxWidth={270}
            onCloseClick={() => onSelectUnit(null)}
          >
            <div className="p-1 text-slate-900 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#064E3B]">
                {UNIT_TYPE_LABELS[selectedUnit.type][lang]} · {selectedUnit.code}
              </div>
              <div className="text-sm font-bold leading-snug">
                {selectedUnit.nameEn}
              </div>
              <div className="text-xs text-slate-600 leading-snug">
                {selectedUnit.addressEn || 'Address not added yet'}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500">
                {formatCoords(selectedUnit.lat, selectedUnit.lng)} ·{' '}
                {contactCountByUnit[selectedUnit.id] ?? 0} {t.contactsCount}
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <a
                  href={getGoogleMapsDirectionsUrl(selectedUnit.lat, selectedUnit.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-8 px-2.5 rounded-md bg-[#064E3B] text-white text-xs font-medium inline-flex items-center justify-center gap-1"
                >
                  <Navigation className="w-3 h-3 shrink-0" />
                  <span>Directions</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenUnitModal(selectedUnit.id)}
                  className="h-8 px-2.5 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </button>
              </div>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function UnitMapDirectory({
  units,
  contactCountByUnit,
  lang,
  hasMapsKey,
  quotaExceeded,
  onOpenUnitModal,
}: UnitMapDirectoryProps) {
  const t = TEXT[lang];
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hq' | UnitType>('all');
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>('hq-pilkhana');

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (typeFilter === 'hq' && u.category !== 'hq') return false;
      if (typeFilter !== 'all' && typeFilter !== 'hq' && u.type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.nameEn.toLowerCase().includes(q) ||
        u.nameBn.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        u.addressEn.toLowerCase().includes(q) ||
        u.addressBn.toLowerCase().includes(q)
      );
    });
  }, [units, search, typeFilter]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) ?? null,
    [units, selectedUnitId]
  );

  const filterChips: Array<{ id: 'all' | 'hq' | UnitType; label: string }> = [
    { id: 'all', label: t.showAllPins },
    { id: 'hq', label: t.hqShort },
    { id: 'region', label: UNIT_TYPE_LABELS.region[lang] },
    { id: 'sector', label: UNIT_TYPE_LABELS.sector[lang] },
    { id: 'battalion', label: UNIT_TYPE_LABELS.battalion[lang] },
    { id: 'bop', label: UNIT_TYPE_LABELS.bop[lang] },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {t.browseUnitsHeading}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">{t.browseUnitsSub}</p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {filteredUnits.length} {t.unitsCount}
        </div>
      </div>

      {/* Main Split: List + Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Unit Browser */}
        <div className="lg:col-span-5 xl:col-span-4 bg-white border border-slate-200 rounded-xl flex flex-col max-h-[600px] overflow-hidden">
          <div className="p-3 border-b border-slate-100 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'bn' ? 'ইউনিট বা ঠিকানা খুঁজুন...' : 'Search units or addresses...'}
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-[#064E3B] focus:outline-none text-xs"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto clean-scroll pb-0.5">
              {filterChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setTypeFilter(chip.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    typeFilter === chip.id
                      ? 'bg-[#064E3B] text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto clean-scroll divide-y divide-slate-100">
            {filteredUnits.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                {t.noResultsTitle}
              </div>
            ) : (
              filteredUnits.map((unit) => {
                const isSelected = unit.id === selectedUnitId;
                return (
                  <div
                    key={unit.id}
                    className={`p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#ECFDF5]/80'
                        : 'hover:bg-slate-50'
                    }`}
                    onClick={() => setSelectedUnitId(unit.id)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                          <span className={unit.isControlRoom ? 'text-[#DC2626] font-semibold' : 'text-[#064E3B]'}>
                            {UNIT_TYPE_LABELS[unit.type][lang]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{unit.code}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 mt-0.5 leading-snug">
                          {unit.nameEn}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {unit.addressEn || 'Address not added yet'}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {contactCountByUnit[unit.id] ?? 0}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2 text-xs">
                      {hasPhoneNumber(unit.phone) ? (
                        <a
                          href={formatPhoneHref(unit.phone)}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-slate-700 hover:text-[#064E3B] font-mono tabular-nums"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{unit.phone}</span>
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          Not Added Yet
                        </span>
                      )}
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenUnitModal(unit.id);
                        }}
                        className="text-[#064E3B] font-medium hover:underline cursor-pointer"
                      >
                        {hasValidCoords(unit) ? t.viewOnMap : 'Details'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Interactive Google Map */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          {hasMapsKey ? (
            <LocatorMapCanvas
              units={filteredUnits}
              selectedUnit={selectedUnit}
              contactCountByUnit={contactCountByUnit}
              lang={lang}
              quotaExceeded={quotaExceeded}
              onSelectUnit={setSelectedUnitId}
              onOpenUnitModal={onOpenUnitModal}
            />
          ) : (
            <div className="h-[520px] w-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
              <MapPin className="w-8 h-8 text-[#064E3B] mb-2" />
              <h3 className="text-sm font-semibold text-slate-900">
                {t.mapFallbackTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {t.mapFallbackDesc}
              </p>
            </div>
          )}

          {/* Subtle Map Legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600 px-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
              <span>{lang === 'bn' ? 'কন্ট্রোল রুম / সদর' : 'Control Room'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#064E3B]" />
              <span>{lang === 'bn' ? 'বিজিবি সদর দপ্তর' : 'HQ Wing / Branch'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
              <span>{lang === 'bn' ? 'মাঠ ফরমেশন / বিওপি' : 'Field Unit / BOP'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] border border-[#064E3B]" />
              <span>{lang === 'bn' ? 'নির্বাচিত ইউনিট' : 'Selected Unit'}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
