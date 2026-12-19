import {
  Check,
  Copy,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  PhoneCall,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { TEXT } from '../data/translations';
import type { ControlRoom, Language, Unit } from '../types/directory';
import {
  formatPhoneHref,
  formatSmsHref,
  formatWhatsAppHref,
  hasPhoneNumber,
  hasValidCoords,
} from '../utils/formatters';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ControlRoomsBarProps {
  lang: Language;
  controlRooms: ControlRoom[];
  unitById: Record<string, Unit>;
  adminMode: boolean;
  onCopy: (text: string, message: string) => void;
  onViewMap: (room: ControlRoom) => void;
  onAdd: () => void;
  onEdit: (room: ControlRoom) => void;
  onDelete: (roomId: string) => void;
}

export function ControlRoomsBar({
  lang,
  controlRooms,
  unitById,
  adminMode,
  onCopy,
  onViewMap,
  onAdd,
  onEdit,
  onDelete,
}: ControlRoomsBarProps) {
  const t = TEXT[lang];
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const handleCopy = (cr: ControlRoom) => {
    if (!hasPhoneNumber(cr.phone)) return;
    onCopy(cr.phone, `${t.copyPhoneToast}: ${cr.phone}`);
    setCopiedId(cr.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === cr.id ? null : prev));
    }, 1800);
  };

  return (
    <section
      aria-labelledby="control-rooms-heading"
      className="bg-white border border-red-200/80 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-3.5 bg-red-50/70 border-b border-red-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-[#DC2626] text-white inline-flex items-center justify-center shrink-0">
            <PhoneCall className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="control-rooms-heading"
              className="text-sm font-semibold text-red-950 leading-tight"
            >
              {t.emergencyHeading}
            </h2>
            <p className="text-xs text-red-800/80 leading-snug">{t.emergencySub}</p>
          </div>
        </div>

        {adminMode && (
          <button
            type="button"
            onClick={onAdd}
            className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Emergency Number</span>
          </button>
        )}
      </div>

      {controlRooms.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-xs text-slate-500">
            No emergency control room numbers listed yet.
          </p>
          {adminMode && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-3 h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Emergency Number</span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {controlRooms.map((cr) => {
            const hasCoords = hasValidCoords(cr);
            const hasMap = hasCoords || hasValidCoords(unitById[cr.unitId]);
            const hasPhone = hasPhoneNumber(cr.phone);
            const whatsappHref = hasPhone ? formatWhatsAppHref(cr.phone) : null;
            const isCopied = copiedId === cr.id;
            const isConfirmingDelete = pendingDeleteId === cr.id;

            return (
              <div
                key={cr.id}
                className={`flex flex-col justify-between gap-3 p-3.5 rounded-lg border bg-white transition-colors ${
                  isConfirmingDelete
                    ? 'border-red-300 bg-red-50/30'
                    : 'border-slate-200 hover:border-red-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-red-700 font-medium">
                      <span className="truncate">{cr.subtitleEn}</span>
                      {cr.priority === 'critical' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="shrink-0">24/7</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                      {cr.titleEn}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs tabular-nums text-slate-700">
                      {hasPhone ? (
                        <span>{cr.phone}</span>
                      ) : (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-500 font-sans text-[11px] font-medium">
                          Not Added Yet
                        </span>
                      )}
                      {cr.tnt && (
                        <>
                          <span className="text-slate-300" aria-hidden="true">
                            |
                          </span>
                          <span className="text-slate-500">TNT {cr.tnt}</span>
                        </>
                      )}
                      {adminMode && !hasPhone && (
                        <button
                          type="button"
                          onClick={() => {
                            setPendingDeleteId(null);
                            onEdit(cr);
                          }}
                          className="h-5 px-2 rounded bg-amber-50 hover:bg-amber-100 border border-amber-300 text-[#92400E] font-sans text-[10px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5 shrink-0" />
                          <span>Add Number</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {adminMode && (
                    <div className="flex items-center gap-1 shrink-0">
                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(cr.id);
                              setPendingDeleteId(null);
                            }}
                            className="h-7 px-2 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="h-7 px-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setPendingDeleteId(null);
                              onEdit(cr);
                            }}
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-slate-500 hover:text-[#B45309] inline-flex items-center justify-center transition-colors cursor-pointer"
                            title="Edit Emergency Number"
                            aria-label={`Edit ${cr.titleEn}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(cr.id)}
                            className="w-7 h-7 rounded-md border border-slate-200 bg-white hover:bg-red-50 hover:border-red-300 text-slate-500 hover:text-red-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            title="Delete Emergency Number"
                            aria-label={`Delete ${cr.titleEn}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className={`grid gap-1.5 ${
                    whatsappHref ? 'grid-cols-5' : 'grid-cols-4'
                  }`}
                >
                  {hasPhone ? (
                    <a
                      href={formatPhoneHref(cr.phone)}
                      className="h-9 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      title={t.call}
                      aria-label={`${t.call} ${cr.titleEn}`}
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden 2xl:inline">{t.call}</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="h-9 rounded-md bg-slate-100 border border-slate-200 text-slate-400 text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-not-allowed"
                      title="Not Added Yet"
                      aria-label={`${t.call} unavailable`}
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden 2xl:inline">{t.call}</span>
                    </button>
                  )}
                  {hasPhone ? (
                    <a
                      href={formatSmsHref(cr.phone)}
                      className="h-9 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      title={t.sms}
                      aria-label={`${t.sms} ${cr.titleEn}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden 2xl:inline">{t.sms}</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="h-9 rounded-md border border-slate-200 bg-slate-50 text-slate-400 text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-not-allowed"
                      title="Not Added Yet"
                      aria-label={`${t.sms} unavailable`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden 2xl:inline">{t.sms}</span>
                    </button>
                  )}
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 rounded-md border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                      title="WhatsApp Message"
                      aria-label={`WhatsApp ${cr.titleEn}`}
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden 2xl:inline">WA</span>
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={!hasPhone}
                    onClick={() => handleCopy(cr)}
                    className="h-9 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer disabled:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-slate-50 disabled:cursor-not-allowed"
                    title={!hasPhone ? 'Not Added Yet' : isCopied ? t.copied : t.copy}
                    aria-label={hasPhone ? `${t.copy} ${cr.phone}` : `${t.copy} unavailable`}
                  >
                    {isCopied ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#064E3B]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="hidden 2xl:inline">
                      {isCopied ? t.copied : t.copy}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!hasMap}
                    onClick={() => onViewMap(cr)}
                    className="h-9 rounded-md border border-[#064E3B]/25 hover:bg-[#ECFDF5] text-[#064E3B] text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-slate-50 disabled:cursor-not-allowed"
                    title={hasMap ? t.viewOnMap : 'GPS coordinates not added yet'}
                    aria-label={`${t.viewOnMap} ${cr.titleEn}`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden 2xl:inline">Map</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

