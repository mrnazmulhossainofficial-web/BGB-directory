import { ChevronRight, MapPin, Phone } from 'lucide-react';
import { TEXT, UNIT_TYPE_LABELS } from '../data/translations';
import type { Language, Unit } from '../types/directory';
import {
  formatCount,
  formatPhoneHref,
  getParentFormationLabel,
  hasPhoneNumber,
  hasValidCoords,
} from '../utils/formatters';

interface UnitCompactTableProps {
  units: Unit[];
  unitById: Record<string, Unit>;
  appointmentCounts: Record<string, number>;
  branchCounts: Record<string, number>;
  lang: Language;
  onViewMap: (unitId: string) => void;
  onOpenDetails: (unitId: string) => void;
}

export function UnitCompactTable({
  units,
  unitById,
  appointmentCounts,
  branchCounts,
  lang,
  onViewMap,
  onOpenDetails,
}: UnitCompactTableProps) {
  const t = TEXT[lang];

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto clean-scroll">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <th className="py-3 pl-5 pr-3">{t.colUnit}</th>
              <th className="py-3 px-3">{t.appointmentsLabel}</th>
              <th className="py-3 px-3">{t.branchesLabel}</th>
              <th className="py-3 px-3">{t.colContact}</th>
              <th className="py-3 pl-3 pr-5 text-right">{t.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {units.map((unit) => {
              const parentLabel = getParentFormationLabel(unit, unitById, lang);
              const hasPhone = hasPhoneNumber(unit.phone);
              const hasCoords = hasValidCoords(unit);
              return (
                <tr
                  key={unit.id}
                  onClick={() => onOpenDetails(unit.id)}
                  className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <td className="py-3.5 pl-5 pr-3">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-[#064E3B]">
                        {UNIT_TYPE_LABELS[unit.type][lang]}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-mono text-slate-500">{unit.code}</span>
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {unit.nameEn}
                    </div>
                    {parentLabel && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        {parentLabel}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs text-slate-700">
                    {formatCount(appointmentCounts[unit.id] ?? 0, lang)}
                  </td>
                  <td className="py-3.5 px-3 font-mono tabular-nums text-xs text-slate-700">
                    {formatCount(branchCounts[unit.id] ?? 0, lang)}
                  </td>
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    {hasPhone ? (
                      <div className="font-mono tabular-nums text-xs font-semibold text-slate-900">
                        {unit.phone}
                      </div>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-400">
                        Not Added Yet
                      </span>
                    )}
                    <div className="font-mono tabular-nums text-xs text-slate-500 mt-0.5">
                      {unit.tnt ? `TNT ${unit.tnt}` : '—'}
                    </div>
                  </td>
                  <td
                    className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5">
                      {hasPhone ? (
                        <a
                          href={formatPhoneHref(unit.phone)}
                          className="h-8 w-8 rounded-md bg-[#064E3B] hover:bg-[#04392B] text-white inline-flex items-center justify-center"
                          title={t.call}
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span
                          aria-disabled="true"
                          className="h-8 w-8 rounded-md bg-slate-100 text-slate-300 inline-flex items-center justify-center"
                          title="Not Added Yet"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onViewMap(unit.id)}
                        className={`h-8 px-2.5 rounded-md border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                          hasCoords
                            ? 'border-[#064E3B]/25 bg-white hover:bg-[#ECFDF5] text-[#064E3B]'
                            : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{hasCoords ? 'Map' : 'No GPS'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenDetails(unit.id)}
                        className="h-8 px-2.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{t.expandUnit}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
