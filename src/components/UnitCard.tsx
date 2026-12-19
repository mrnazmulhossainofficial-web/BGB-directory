import {
  Check,
  ChevronRight,
  Copy,
  MapPin,
  MessageSquare,
  Phone,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { BRANCH_CATEGORY_LABELS, TEXT, UNIT_TYPE_LABELS } from '../data/translations';
import type {
  Language,
  Unit,
  UnitAppointment,
  UnitBranch,
} from '../types/directory';
import {
  formatCount,
  formatPhoneHref,
  formatSmsHref,
  formatWhatsAppHref,
  getParentFormationLabel,
  hasPhoneNumber,
  hasValidCoords,
} from '../utils/formatters';
import { WhatsAppIcon } from './WhatsAppIcon';

interface UnitCardProps {
  unit: Unit;
  unitById: Record<string, Unit>;
  appointments: UnitAppointment[];
  branches: UnitBranch[];
  matchedAppointmentIds: string[];
  matchedBranchIds: string[];
  searchQuery: string;
  lang: Language;
  favorites: string[];
  onToggleFavorite: (favKey: string) => void;
  onCopy: (text: string, message: string) => void;
  onViewMap: (unitId: string) => void;
  onOpenDetails: (unitId: string) => void;
}

interface QuickActionRowProps {
  favKey: string;
  title: string;
  subtitle: string;
  phone: string;
  tnt?: string;
  isHighlighted: boolean;
  isFavorite: boolean;
  lang: Language;
  onToggleFavorite: (favKey: string) => void;
  onCopy: (text: string, message: string) => void;
}

function QuickActionRow({
  favKey,
  title,
  subtitle,
  phone,
  tnt,
  isHighlighted,
  isFavorite,
  lang,
  onToggleFavorite,
  onCopy,
}: QuickActionRowProps) {
  const t = TEXT[lang];
  const [copied, setCopied] = useState(false);
  const hasPhone = hasPhoneNumber(phone);
  const whatsappHref = hasPhone ? formatWhatsAppHref(phone) : null;

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!hasPhone) return;
    onCopy(phone, `${t.copyPhoneToast}: ${phone}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={`px-3 py-2.5 rounded-lg border transition-colors flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 ${
        isHighlighted
          ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-200'
          : 'bg-slate-50/70 border-slate-100 hover:bg-slate-50'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-xs font-semibold text-slate-900 truncate">
            {title}
          </span>
          {isHighlighted && (
            <span className="text-[10px] font-semibold text-[#B45309] shrink-0">
              · Match
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
          {subtitle && (
            <>
              <span>{subtitle}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
            </>
          )}
          {hasPhone ? (
            <span className="font-mono tabular-nums text-slate-700 font-medium">
              {phone}
            </span>
          ) : (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-medium">
              Not Added Yet
            </span>
          )}
          {tnt && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono tabular-nums text-slate-600">
                TNT {tnt}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {hasPhone ? (
          <a
            href={formatPhoneHref(phone)}
            className="w-8 h-8 rounded-md bg-[#064E3B] hover:bg-[#04392B] text-white inline-flex items-center justify-center transition-colors"
            title={t.call}
            aria-label={`${t.call} ${title}`}
          >
            <Phone className="w-3.5 h-3.5" />
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="w-8 h-8 rounded-md bg-slate-100 text-slate-300 inline-flex items-center justify-center"
            title="Not Added Yet"
          >
            <Phone className="w-3.5 h-3.5" />
          </span>
        )}
        {hasPhone ? (
          <a
            href={formatSmsHref(phone)}
            className="w-8 h-8 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors"
            title={t.sms}
            aria-label={`${t.sms} ${title}`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="w-8 h-8 rounded-md border border-slate-100 bg-slate-50 text-slate-300 inline-flex items-center justify-center"
            title="Not Added Yet"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </span>
        )}
        {whatsappHref ? (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-8 h-8 rounded-md border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 inline-flex items-center justify-center transition-colors"
            title="WhatsApp Message"
            aria-label={`WhatsApp ${title}`}
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
          </a>
        ) : !hasPhone ? (
          <span
            aria-disabled="true"
            className="w-8 h-8 rounded-md border border-slate-100 bg-slate-50 text-slate-300 inline-flex items-center justify-center"
            title="Not Added Yet"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
          </span>
        ) : null}
        <button
          type="button"
          disabled={!hasPhone}
          onClick={handleCopy}
          className="w-8 h-8 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          title={hasPhone ? (copied ? t.copied : t.copy) : 'Not Added Yet'}
          aria-label={`${t.copy} ${phone}`}
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#064E3B]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onToggleFavorite(favKey)}
          className={`w-8 h-8 rounded-md border inline-flex items-center justify-center transition-colors cursor-pointer ${
            isFavorite
              ? 'border-amber-200 bg-amber-50 text-[#B45309]'
              : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-700'
          }`}
          title={isFavorite ? t.removeFavorite : t.addFavorite}
          aria-pressed={isFavorite}
        >
          <Star className="w-3.5 h-3.5" fill={isFavorite ? '#F59E0B' : 'none'} />
        </button>
      </div>
    </div>
  );
}

export function UnitCard({
  unit,
  unitById,
  appointments,
  branches,
  matchedAppointmentIds,
  matchedBranchIds,
  searchQuery,
  lang,
  favorites,
  onToggleFavorite,
  onCopy,
  onViewMap,
  onOpenDetails,
}: UnitCardProps) {
  const t = TEXT[lang];
  const parentLabel = getParentFormationLabel(unit, unitById, lang);
  const totalContacts = appointments.length + branches.length;
  const hasQuery = searchQuery.trim().length > 0;
  const matchSetAppt = new Set(matchedAppointmentIds);
  const matchSetBranch = new Set(matchedBranchIds);
  const hasItemMatches =
    hasQuery && (matchedAppointmentIds.length > 0 || matchedBranchIds.length > 0);

  // Build rows shown inside the card preview
  const previewAppointments = hasItemMatches
    ? appointments.filter((a) => matchSetAppt.has(a.id)).slice(0, 3)
    : appointments.slice(0, 3);

  const previewBranches = hasItemMatches
    ? branches.filter((b) => matchSetBranch.has(b.id)).slice(0, 3)
    : branches.filter((b) => b.category === 'control_room').slice(0, 1);

  const uniqueBranchCategories = Array.from(
    new Set(branches.map((b) => BRANCH_CATEGORY_LABELS[b.category][lang]))
  );

  return (
    <article
      onClick={() => onOpenDetails(unit.id)}
      className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#064E3B]/45 hover:shadow-sm transition-all cursor-pointer"
    >
      {/* Unit Card Header */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
              <span
                className={`font-semibold ${
                  unit.isControlRoom ? 'text-[#DC2626]' : 'text-[#064E3B]'
                }`}
              >
                {UNIT_TYPE_LABELS[unit.type][lang]}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono text-slate-500">{unit.code}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-600 tabular-nums">
                {formatCount(totalContacts, lang)} {t.contactsCount}
              </span>
            </div>

            <h3 className="text-[17px] font-bold text-slate-900 mt-1 leading-snug">
              {unit.nameEn}
            </h3>
            {parentLabel && (
              <p className="text-xs text-slate-600 mt-1.5 leading-snug">
                {parentLabel}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewMap(unit.id);
            }}
            className={`h-9 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              hasValidCoords(unit)
                ? 'bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#064E3B] border-[#064E3B]/20'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {hasValidCoords(unit) ? t.viewOnMap : 'No GPS'}
            </span>
            <span className="sm:hidden">{hasValidCoords(unit) ? 'Map' : 'GPS'}</span>
          </button>
        </div>

        {/* Highlight notice when search hits inner items */}
        {hasItemMatches && (
          <div className="text-[11px] font-medium text-[#B45309] bg-amber-50/70 border border-amber-200/80 rounded-lg px-3 py-1.5">
            {t.matchedItems}:{' '}
            <span className="font-mono tabular-nums font-semibold">
              {formatCount(matchedAppointmentIds.length + matchedBranchIds.length, lang)}
            </span>
          </div>
        )}

        {/* Inline Direct Action Rows */}
        <div className="space-y-2 pt-1">
          {previewAppointments.map((appt) => {
            const favKey = `appt:${appt.id}`;
            return (
              <QuickActionRow
                key={appt.id}
                favKey={favKey}
                title={lang === 'bn' ? appt.titleBn : appt.titleEn}
                subtitle={lang === 'bn' ? appt.rankBn : appt.rankEn}
                phone={appt.mobile}
                tnt={appt.intercom}
                isHighlighted={hasQuery && matchSetAppt.has(appt.id)}
                isFavorite={favorites.includes(favKey)}
                lang={lang}
                onToggleFavorite={onToggleFavorite}
                onCopy={onCopy}
              />
            );
          })}

          {previewBranches.map((br) => {
            const favKey = `branch:${br.id}`;
            return (
              <QuickActionRow
                key={br.id}
                favKey={favKey}
                title={lang === 'bn' ? br.nameBn : br.nameEn}
                subtitle={BRANCH_CATEGORY_LABELS[br.category][lang]}
                phone={br.mobile}
                tnt={br.tnt}
                isHighlighted={hasQuery && matchSetBranch.has(br.id)}
                isFavorite={favorites.includes(favKey)}
                lang={lang}
                onToggleFavorite={onToggleFavorite}
                onCopy={onCopy}
              />
            );
          })}
        </div>
      </div>

      {/* Footer: Branch summary + Expand */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] text-slate-500 leading-snug line-clamp-1 min-w-0 flex-1">
          {uniqueBranchCategories.join(' · ')}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDetails(unit.id);
          }}
          className="h-9 px-3.5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <span>{t.expandUnit}</span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>
    </article>
  );
}
