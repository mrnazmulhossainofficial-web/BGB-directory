import {
  AdvancedMarker,
  APILoadingStatus,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
  Phone,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { TEXT, UNIT_TYPE_LABELS } from '../data/translations';
import type { Language, Unit, UnitAppointment } from '../types/directory';
import {
  formatCoords,
  formatPhoneHref,
  formatWhatsAppHref,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsSearchUrl,
  getUnitHierarchyPath,
  hasPhoneNumber,
  hasValidCoords,
} from '../utils/formatters';
import { WhatsAppIcon } from './WhatsAppIcon';
import { ModalOverlay } from './ModalOverlay';

interface MapModalProps {
  unit: Unit | null;
  unitById: Record<string, Unit>;
  appointmentsInUnit: UnitAppointment[];
  lang: Language;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
  onClose: () => void;
  onCopy: (text: string, message: string) => void;
}

function ModalMapPreview({
  unit,
  lang,
  quotaExceeded,
}: {
  unit: Unit;
  lang: Language;
  quotaExceeded: boolean;
}) {
  const status = useApiLoadingStatus();
  const t = TEXT[lang];

  const hasCoords = hasValidCoords(unit);

  if (
    !hasCoords ||
    quotaExceeded ||
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-[300px] sm:h-[340px] w-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-11 h-11 rounded-full bg-[#ECFDF5] text-[#064E3B] flex items-center justify-center mb-3">
          <MapPin className="w-5 h-5" />
        </div>
        <h4 className="text-sm font-semibold text-slate-900">
          {hasCoords ? t.mapFallbackTitle : 'GPS Coordinates Not Added Yet'}
        </h4>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          {hasCoords
            ? t.mapFallbackDesc
            : 'An administrator can add verified latitude and longitude coordinates from Edit Unit Info in Admin Mode.'}
        </p>
        {hasCoords && (
          <div className="mt-3 font-mono tabular-nums text-xs font-medium text-[#064E3B] bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
            {formatCoords(unit.lat, unit.lng)}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="h-[300px] sm:h-[340px] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      <GoogleMap
        key={unit.id}
        defaultCenter={{ lat: unit.lat, lng: unit.lng }}
        defaultZoom={unit.type === 'bop' ? 14 : unit.type === 'battalion' ? 13 : 12}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <AdvancedMarker
          position={{ lat: unit.lat, lng: unit.lng }}
          title={unit.nameEn}
        >
          <Pin
            background={unit.isControlRoom ? '#DC2626' : '#064E3B'}
            borderColor="#F59E0B"
            glyphColor="#FFFFFF"
          />
        </AdvancedMarker>
      </GoogleMap>
    </div>
  );
}

export function MapModal({
  unit,
  unitById,
  appointmentsInUnit,
  lang,
  hasMapsKey,
  quotaExceeded,
  onClose,
  onCopy,
}: MapModalProps) {
  const t = TEXT[lang];
  const [copiedCoords, setCopiedCoords] = useState(false);

  if (!unit) return null;

  const hierarchyPath = getUnitHierarchyPath(unit, unitById, lang);
  const hasCoords = hasValidCoords(unit);
  const hasPhone = hasPhoneNumber(unit.phone);
  const coordsStr = hasCoords
    ? `${unit.lat.toFixed(6)}, ${unit.lng.toFixed(6)}`
    : '';

  const handleCopyCoords = () => {
    if (!hasCoords) return;
    onCopy(coordsStr, `${t.copyCoordsToast}: ${coordsStr}`);
    setCopiedCoords(true);
    window.setTimeout(() => setCopiedCoords(false), 1800);
  };

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="map-modal-title"
      paddingClass="p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#064E3B] flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{UNIT_TYPE_LABELS[unit.type][lang]}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-500">{unit.code}</span>
            </div>
            <h2
              id="map-modal-title"
              className="text-lg font-bold text-slate-900 mt-0.5 leading-tight"
            >
              {unit.nameEn}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {hasMapsKey && hasCoords ? (
            <ModalMapPreview
              unit={unit}
              lang={lang}
              quotaExceeded={quotaExceeded}
            />
          ) : (
            <div className="h-[240px] w-full rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
              <MapPin className="w-7 h-7 text-[#064E3B] mb-2" />
              <h4 className="text-sm font-semibold text-slate-900">
                {hasCoords ? t.mapFallbackTitle : 'GPS Coordinates Not Added Yet'}
              </h4>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                {hasCoords
                  ? t.mapFallbackDesc
                  : 'An administrator can add verified GPS coordinates in Admin Mode.'}
              </p>
              {hasCoords && (
                <div className="mt-3 font-mono tabular-nums text-xs font-medium text-[#064E3B] bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
                  {formatCoords(unit.lat, unit.lng)}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            {hasCoords ? (
              <>
                <a
                  href={getGoogleMapsDirectionsUrl(unit.lat, unit.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-[220px] h-11 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Navigation className="w-4 h-4 shrink-0" />
                  <span>{t.directions}</span>
                </a>
                <a
                  href={getGoogleMapsSearchUrl(unit.lat, unit.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>{t.openInMaps}</span>
                </a>
              </>
            ) : (
              <span className="h-11 px-4 rounded-lg bg-slate-100 text-slate-500 text-xs font-medium inline-flex items-center gap-2">
                <Navigation className="w-4 h-4 shrink-0 opacity-50" />
                <span>Directions unavailable until GPS coordinates are added</span>
              </span>
            )}
            {hasPhone && (
              <a
                href={formatPhoneHref(unit.phone)}
                className="h-11 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0 text-[#064E3B]" />
                <span className="font-mono tabular-nums text-xs">{unit.phone}</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
            <div>
              <div className="text-xs font-medium text-slate-500">
                {t.address}
              </div>
              <div className="text-slate-800 mt-1">
                {unit.addressEn || 'Not Added Yet'}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-500">
                {t.coordinates}
              </div>
              {hasCoords ? (
                <div className="mt-1 flex items-center gap-2">
                  <span className="font-mono tabular-nums text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-md">
                    {formatCoords(unit.lat, unit.lng)}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    className="h-8 px-2.5 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCoords ? (
                      <Check className="w-3.5 h-3.5 text-[#064E3B]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedCoords ? t.copied : t.copy}</span>
                  </button>
                </div>
              ) : (
                <div className="mt-1 text-xs text-slate-400">Not Added Yet</div>
              )}
            </div>

            <div className="sm:col-span-2">
              <div className="text-xs font-medium text-slate-500">
                {t.hierarchyPath}
              </div>
              <div className="mt-1 text-xs text-slate-700 flex flex-wrap items-center gap-1.5">
                {hierarchyPath.map((segment, idx) => (
                  <span key={`${segment}-${idx}`} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <span className="text-slate-300">/</span>}
                    <span className={idx === hierarchyPath.length - 1 ? 'font-semibold text-[#064E3B]' : ''}>
                      {segment}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-700 mb-2.5">
              {t.postedOfficers} ({appointmentsInUnit.length})
            </h3>
            {appointmentsInUnit.length === 0 ? (
              <p className="text-xs text-slate-500">{t.noOfficersInUnit}</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                {appointmentsInUnit.map((appt) => {
                  const whatsappHref = formatWhatsAppHref(appt.mobile);
                  return (
                    <div
                      key={appt.id}
                      className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900">
                          {appt.titleEn}
                        </span>
                        <div className="text-[#064E3B] font-medium mt-0.5">
                          {appt.rankEn || 'Appointment'}
                          {appt.intercom ? (
                            <span className="text-slate-500 font-mono"> · TNT {appt.intercom}</span>
                          ) : null}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {hasPhoneNumber(appt.mobile) ? (
                          <a
                            href={formatPhoneHref(appt.mobile)}
                            className="font-mono tabular-nums font-medium text-[#064E3B] hover:underline"
                          >
                            {appt.mobile}
                          </a>
                        ) : (
                          <span className="text-[11px] text-slate-400">Not Added Yet</span>
                        )}
                        {whatsappHref && (
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-7 h-7 rounded-md border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 inline-flex items-center justify-center transition-colors"
                            title="WhatsApp Message"
                            aria-label={`WhatsApp ${appt.titleEn}`}
                          >
                            <WhatsAppIcon className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}
