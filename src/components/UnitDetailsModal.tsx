import {
  ArrowRightLeft,
  Check,
  Copy,
  Mail,
  MapPin,
  MessageSquare,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BRANCH_CATEGORY_LABELS,
  BRANCH_CATEGORY_ORDER,
  TEXT,
  UNIT_TYPE_LABELS,
} from '../data/translations';
import type {
  BranchCategory,
  Language,
  Unit,
  UnitAppointment,
  UnitBranch,
} from '../types/directory';
import {
  formatCoords,
  formatCount,
  formatPhoneHref,
  formatSmsHref,
  formatWhatsAppHref,
  getGoogleMapsDirectionsUrl,
  getParentFormationLabel,
  hasPhoneNumber,
  hasValidCoords,
  matchesSearchTerm,
} from '../utils/formatters';
import { EditUnitLocationModal } from './EditUnitLocationModal';
import {
  AppointmentInlineForm,
  BranchInlineForm,
} from './UnitAdminForms';
import { WhatsAppIcon } from './WhatsAppIcon';
import { ModalOverlay } from './ModalOverlay';

interface UnitDetailsModalProps {
  unit: Unit | null;
  unitById: Record<string, Unit>;
  appointments: UnitAppointment[];
  branches: UnitBranch[];
  searchQuery: string;
  lang: Language;
  favorites: string[];
  adminMode: boolean;
  hasMapsKey: boolean;
  quotaExceeded: boolean;
  onClose: () => void;
  onToggleFavorite: (favKey: string) => void;
  onCopy: (text: string, message: string) => void;
  onViewMap: (unitId: string) => void;
  onUpdateUnit: (updated: Unit) => void;
  onSaveAppointment: (data: Omit<UnitAppointment, 'id'> & { id?: string }) => void;
  onSaveBranch: (data: Omit<UnitBranch, 'id'> & { id?: string }) => void;
  onTransferAppointment: (appt: UnitAppointment) => void;
  onDeleteAppointment: (apptId: string) => void;
  onDeleteBranch: (branchId: string) => void;
}

export function UnitDetailsModal({
  unit,
  unitById,
  appointments,
  branches,
  searchQuery,
  lang,
  favorites,
  adminMode,
  hasMapsKey,
  quotaExceeded,
  onClose,
  onToggleFavorite,
  onCopy,
  onViewMap,
  onUpdateUnit,
  onSaveAppointment,
  onSaveBranch,
  onTransferAppointment,
  onDeleteAppointment,
  onDeleteBranch,
}: UnitDetailsModalProps) {
  const t = TEXT[lang];
  const [branchTab, setBranchTab] = useState<'all' | BranchCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // In-Card Admin Control States
  const [editingUnitInfo, setEditingUnitInfo] = useState(false);
  const [addingAppointment, setAddingAppointment] = useState(false);
  const [editingAppointmentId, setEditingAppointmentId] = useState<string | null>(null);
  const [addingBranch, setAddingBranch] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  // Reset transient forms when switching unit or toggling Admin Mode off
  useEffect(() => {
    setEditingUnitInfo(false);
    setAddingAppointment(false);
    setEditingAppointmentId(null);
    setAddingBranch(false);
    setEditingBranchId(null);
    setConfirmDeleteKey(null);
  }, [unit?.id, adminMode]);

  const matchedAppointmentSet = useMemo(() => {
    const ids = new Set<string>();
    if (!searchQuery.trim()) return ids;
    for (const a of appointments) {
      if (
        matchesSearchTerm(searchQuery, [
          a.titleEn,
          a.titleBn,
          a.shortCode,
          a.rankEn,
          a.rankBn,
          a.mobile,
          a.intercom,
          a.email,
        ])
      ) {
        ids.add(a.id);
      }
    }
    return ids;
  }, [appointments, searchQuery]);

  const matchedBranchSet = useMemo(() => {
    const ids = new Set<string>();
    if (!searchQuery.trim()) return ids;
    for (const b of branches) {
      if (
        matchesSearchTerm(searchQuery, [
          b.nameEn,
          b.nameBn,
          b.deskEn,
          b.deskBn,
          BRANCH_CATEGORY_LABELS[b.category].en,
          BRANCH_CATEGORY_LABELS[b.category].bn,
          b.mobile,
          b.tnt,
          b.email,
        ])
      ) {
        ids.add(b.id);
      }
    }
    return ids;
  }, [branches, searchQuery]);

  useEffect(() => {
    if (!unit) return;
    if (matchedBranchSet.size > 0) {
      const matchedCategories = Array.from(
        new Set(
          branches
            .filter((b) => matchedBranchSet.has(b.id))
            .map((b) => b.category)
        )
      );
      setBranchTab(matchedCategories.length === 1 ? matchedCategories[0] : 'all');
    } else {
      setBranchTab('all');
    }
  }, [unit, branches, matchedBranchSet]);

  if (!unit) return null;

  const sortedAppointments = [...appointments].sort(
    (a, b) => a.seniorityOrder - b.seniorityOrder
  );

  const presentCategories = BRANCH_CATEGORY_ORDER.filter((cat) =>
    branches.some((b) => b.category === cat)
  );

  const visibleBranches =
    branchTab === 'all'
      ? branches
      : branches.filter((b) => b.category === branchTab);

  const parentLabel = getParentFormationLabel(unit, unitById, lang);

  const handleCopy = (id: string, phone: string) => {
    onCopy(phone, `${t.copyPhoneToast}: ${phone}`);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  return (
    <ModalOverlay
      layer="base"
      ariaLabelledBy="unit-details-title"
      paddingClass="p-2 sm:p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-4xl h-[92%] sm:h-auto sm:max-h-[90%] min-h-0 bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Green Unit Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#064E3B] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-emerald-100/90">
              <span className="font-semibold text-[#F59E0B]">
                {UNIT_TYPE_LABELS[unit.type][lang]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{unit.code}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatCount(appointments.length + branches.length, lang)}{' '}
                {t.contactsCount}
              </span>
            </div>
            <h2
              id="unit-details-title"
              className="text-base sm:text-xl font-bold mt-1 leading-tight break-words"
            >
              {lang === 'bn' ? unit.nameBn : unit.nameEn}
            </h2>
            <p className="text-xs text-emerald-100/80 mt-0.5 break-words">
              {parentLabel || (lang === 'bn' ? unit.addressBn : unit.addressEn)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Independently Scrollable Body (Location Strip, Admin Controls, Section A & Section B) */}
        <div className="flex-1 min-h-0 overflow-y-auto clean-scroll overscroll-contain">
          {/* Location & Navigation Action Strip */}
          <div className="px-4 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0 text-xs text-slate-600">
              <div className="font-medium text-slate-800 break-words">
                {unit.addressEn || 'Address not added yet'}
              </div>
            {hasValidCoords(unit) ? (
              <div className="font-mono tabular-nums text-[11px] text-slate-500 mt-0.5">
                {formatCoords(unit.lat, unit.lng)}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400 mt-0.5">
                GPS coordinates not added yet
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasValidCoords(unit) ? (
              <>
                <button
                  type="button"
                  onClick={() => onViewMap(unit.id)}
                  className="h-9 px-3.5 rounded-lg border border-[#064E3B]/25 bg-white hover:bg-[#ECFDF5] text-[#064E3B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{t.viewOnMap}</span>
                </button>
                <a
                  href={getGoogleMapsDirectionsUrl(unit.lat, unit.lng)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{t.directions}</span>
                </a>
              </>
            ) : adminMode ? (
              <button
                type="button"
                onClick={() => {
                  setEditingUnitInfo(true);
                  setAddingAppointment(false);
                  setAddingBranch(false);
                }}
                className="h-9 px-3.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#92400E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add GPS & Unit Info</span>
              </button>
            ) : (
              <span className="h-9 px-3 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap">
                <MapPin className="w-3.5 h-3.5 opacity-60" />
                <span>No GPS Added</span>
              </span>
            )}
          </div>
        </div>

        {/* Contextual Admin Controls Bar (Visible only when Admin Mode is ON) */}
        {adminMode && (
          <div className="px-4 sm:px-6 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-950">
              {t.adminControlsHint}
            </span>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddingAppointment(true);
                  setEditingAppointmentId(null);
                  setEditingUnitInfo(false);
                }}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{t.addAppointmentShort}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingBranch(true);
                  setEditingBranchId(null);
                  setEditingUnitInfo(false);
                }}
                className="h-8 px-2.5 sm:px-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{t.addBranchShort}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingUnitInfo((prev) => !prev);
                  setAddingAppointment(false);
                  setAddingBranch(false);
                }}
                className="h-8 px-2.5 sm:px-3 rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 text-amber-950 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3 shrink-0" />
                <span>{t.editUnitInfo}</span>
              </button>
            </div>
          </div>
        )}

        {/* Two-Section Details Content */}
        <div className="p-4 sm:p-6 space-y-6 sm:space-y-8">
          {/* SECTION A: Key Appointments (WITHOUT personal names) */}
          <section aria-labelledby="section-a-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h3
                  id="section-a-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {t.sectionA}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t.sectionASub}</p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {formatCount(sortedAppointments.length, lang)} {t.officersCount}
              </span>
            </div>

            {adminMode && addingAppointment && (
              <AppointmentInlineForm
                unit={unit}
                lang={lang}
                onCancel={() => setAddingAppointment(false)}
                onSave={(data) => {
                  onSaveAppointment(data);
                  setAddingAppointment(false);
                }}
              />
            )}

            {sortedAppointments.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">{t.noOfficersInUnit}</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {sortedAppointments.map((appt) => {
                  const favKey = `appt:${appt.id}`;
                  const isFav = favorites.includes(favKey);
                  const isMatch = matchedAppointmentSet.has(appt.id);
                  const isCopied = copiedId === favKey;
                  const isEditingThis = editingAppointmentId === appt.id;
                  const isConfirmingDelete = confirmDeleteKey === favKey;
                  const hasPhone = hasPhoneNumber(appt.mobile);
                  const whatsappHref = hasPhone ? formatWhatsAppHref(appt.mobile) : null;

                  if (adminMode && isEditingThis) {
                    return (
                      <div key={appt.id} className="p-3 bg-white">
                        <AppointmentInlineForm
                          unit={unit}
                          initial={appt}
                          lang={lang}
                          onCancel={() => setEditingAppointmentId(null)}
                          onSave={(data) => {
                            onSaveAppointment(data);
                            setEditingAppointmentId(null);
                          }}
                        />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={appt.id}
                      className={`p-3.5 sm:px-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 transition-colors ${
                        isMatch ? 'bg-amber-50' : 'bg-white hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-sm font-semibold text-slate-900">
                            {appt.titleEn}
                          </span>
                          {appt.rankEn && (
                            <>
                              <span className="text-xs text-slate-400">·</span>
                              <span className="text-xs font-medium text-[#064E3B]">
                                {appt.rankEn}
                              </span>
                            </>
                          )}
                          {adminMode && (
                            <>
                              <span className="text-xs text-slate-300">·</span>
                              <span className="font-mono text-[11px] text-slate-400">
                                #{appt.seniorityOrder}
                              </span>
                            </>
                          )}
                          {isMatch && (
                            <span className="text-[11px] font-semibold text-[#B45309]">
                              · Matched
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums">
                          {hasPhone ? (
                            <span className="font-semibold text-slate-900">
                              {appt.mobile}
                            </span>
                          ) : (
                            <span className="font-sans inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px] font-medium">
                              Not Added Yet
                            </span>
                          )}
                          <span className="text-slate-500">
                            TNT: {appt.intercom || '—'}
                          </span>
                          {appt.email && (
                            <a
                              href={`mailto:${appt.email}`}
                              className="text-[#064E3B] hover:underline inline-flex items-center gap-1"
                            >
                              <Mail className="w-3 h-3 shrink-0" />
                              <span>{appt.email}</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-lg px-2.5 h-9">
                            <span className="text-xs font-semibold text-red-800">
                              {t.confirmDeletePrompt}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAppointment(appt.id);
                                setConfirmDeleteKey(null);
                              }}
                              className="h-6 px-2 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              {t.confirmYes}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="h-6 px-2 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium cursor-pointer"
                            >
                              {t.confirmNo}
                            </button>
                          </div>
                        ) : (
                          <>
                            {adminMode && !hasPhone && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAppointmentId(appt.id);
                                  setAddingAppointment(false);
                                }}
                                className="h-9 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#92400E] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Number</span>
                              </button>
                            )}
                            {hasPhone ? (
                              <a
                                href={formatPhoneHref(appt.mobile)}
                                className="h-9 px-3 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>{t.call}</span>
                              </a>
                            ) : (
                              <span
                                aria-disabled="true"
                                className="h-9 px-3 rounded-lg bg-slate-100 text-slate-400 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Phone className="w-3.5 h-3.5 opacity-60" />
                                <span>{t.call}</span>
                              </span>
                            )}
                            {hasPhone ? (
                              <a
                                href={formatSmsHref(appt.mobile)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">{t.sms}</span>
                              </a>
                            ) : (
                              <span
                                aria-disabled="true"
                                className="h-9 px-2.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">{t.sms}</span>
                              </span>
                            )}
                            {whatsappHref ? (
                              <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-2.5 rounded-lg border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                                title="WhatsApp Message"
                                aria-label={`WhatsApp ${appt.titleEn}`}
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">WhatsApp</span>
                              </a>
                            ) : !hasPhone ? (
                              <span
                                aria-disabled="true"
                                className="h-9 px-2.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">WhatsApp</span>
                              </span>
                            ) : null}
                            <button
                              type="button"
                              disabled={!hasPhone}
                              onClick={() => handleCopy(favKey, appt.mobile)}
                              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-[#064E3B]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span className="hidden sm:inline">
                                {isCopied ? t.copied : t.copy}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(favKey)}
                              className={`h-9 w-9 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-colors ${
                                isFav
                                  ? 'border-amber-300 bg-amber-50 text-[#B45309]'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-400 hover:text-slate-700'
                              }`}
                              aria-label={isFav ? t.removeFavorite : t.addFavorite}
                              aria-pressed={isFav}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={isFav ? '#F59E0B' : 'none'}
                              />
                            </button>
                            {adminMode && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAppointmentId(appt.id);
                                    setAddingAppointment(false);
                                  }}
                                  className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
                                  title={t.edit}
                                  aria-label={t.edit}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onTransferAppointment(appt)}
                                  className="h-9 w-9 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-[#B45309] inline-flex items-center justify-center cursor-pointer"
                                  title={t.transfer}
                                  aria-label={t.transfer}
                                >
                                  <ArrowRightLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(favKey)}
                                  className="h-9 w-9 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 inline-flex items-center justify-center cursor-pointer"
                                  title={t.delete}
                                  aria-label={t.delete}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION B: Internal Branches & Desks */}
          <section aria-labelledby="section-b-heading" className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h3
                  id="section-b-heading"
                  className="text-base font-bold text-slate-900"
                >
                  {t.sectionB}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{t.sectionBSub}</p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {formatCount(branches.length, lang)} {t.branchesLabel}
              </span>
            </div>

            {adminMode && addingBranch && (
              <BranchInlineForm
                unit={unit}
                lang={lang}
                onCancel={() => setAddingBranch(false)}
                onSave={(data) => {
                  onSaveBranch(data);
                  setAddingBranch(false);
                }}
              />
            )}

            {/* Branch Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto clean-scroll pb-1">
              <button
                type="button"
                onClick={() => setBranchTab('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  branchTab === 'all'
                    ? 'bg-[#064E3B] text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.allBranches}
              </button>
              {presentCategories.map((cat) => {
                const isActive = branchTab === cat;
                const catHasMatch = branches.some(
                  (b) => b.category === cat && matchedBranchSet.has(b.id)
                );
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBranchTab(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#064E3B] text-white'
                        : catHasMatch
                          ? 'bg-amber-100 text-[#B45309] border border-amber-300'
                          : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {BRANCH_CATEGORY_LABELS[cat][lang]}
                  </button>
                );
              })}
            </div>

            {visibleBranches.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">{t.noBranchesInUnit}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleBranches.map((br) => {
                  const favKey = `branch:${br.id}`;
                  const isFav = favorites.includes(favKey);
                  const isMatch = matchedBranchSet.has(br.id);
                  const isCopied = copiedId === favKey;
                  const isControl = br.category === 'control_room';
                  const isEditingThis = editingBranchId === br.id;
                  const isConfirmingDelete = confirmDeleteKey === favKey;
                  const hasPhone = hasPhoneNumber(br.mobile);
                  const whatsappHref = hasPhone ? formatWhatsAppHref(br.mobile) : null;

                  if (adminMode && isEditingThis) {
                    return (
                      <div key={br.id} className="md:col-span-2">
                        <BranchInlineForm
                          unit={unit}
                          initial={br}
                          lang={lang}
                          onCancel={() => setEditingBranchId(null)}
                          onSave={(data) => {
                            onSaveBranch(data);
                            setEditingBranchId(null);
                          }}
                        />
                      </div>
                    );
                  }

                  return (
                    <div
                      key={br.id}
                      className={`min-w-0 overflow-hidden p-3.5 sm:p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                        isMatch
                          ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-200'
                          : isControl
                            ? 'bg-red-50/40 border-red-200'
                            : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div
                              className={`text-[11px] font-semibold ${
                                isControl ? 'text-[#DC2626]' : 'text-[#064E3B]'
                              }`}
                            >
                              {BRANCH_CATEGORY_LABELS[br.category][lang]}
                              {isMatch && (
                                <span className="text-[#B45309]">
                                  {' '}
                                  · {lang === 'bn' ? 'মিল পাওয়া গেছে' : 'Matched'}
                                </span>
                              )}
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 mt-0.5">
                              {lang === 'bn' ? br.nameBn : br.nameEn}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {lang === 'bn' ? br.deskBn : br.deskEn}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => onToggleFavorite(favKey)}
                            className={`w-8 h-8 rounded-lg border inline-flex items-center justify-center shrink-0 cursor-pointer ${
                              isFav
                                ? 'border-amber-300 bg-amber-50 text-[#B45309]'
                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-400 hover:text-slate-700'
                            }`}
                            aria-label={isFav ? t.removeFavorite : t.addFavorite}
                            aria-pressed={isFav}
                          >
                            <Star
                              className="w-3.5 h-3.5"
                              fill={isFav ? '#F59E0B' : 'none'}
                            />
                          </button>
                        </div>

                        <div className="text-xs font-mono tabular-nums space-y-1 pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-sans text-slate-500">
                              {t.officialMobile}
                            </span>
                            {hasPhone ? (
                              <span className="font-semibold text-slate-900">
                                {br.mobile}
                              </span>
                            ) : (
                              <span className="font-sans inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px] font-medium">
                                Not Added Yet
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-sans text-slate-500">
                              {t.intercom}
                            </span>
                            <span className="text-slate-700">{br.tnt || '—'}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-sans text-slate-500">
                              {t.email}
                            </span>
                            {br.email ? (
                              <a
                                href={`mailto:${br.email}`}
                                className="text-[#064E3B] hover:underline truncate max-w-[160px] sm:max-w-[190px]"
                              >
                                {br.email}
                              </a>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                        {isConfirmingDelete ? (
                          <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2 min-h-9">
                            <span className="text-xs font-semibold text-red-800">
                              {t.confirmDeletePrompt}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteBranch(br.id);
                                  setConfirmDeleteKey(null);
                                }}
                                className="h-6 px-2.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {t.confirmYes}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="h-6 px-2.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium cursor-pointer"
                              >
                                {t.confirmNo}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {adminMode && !hasPhone && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBranchId(br.id);
                                  setAddingBranch(false);
                                }}
                                className="h-9 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#92400E] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Number</span>
                              </button>
                            )}
                            {hasPhone ? (
                              <a
                                href={formatPhoneHref(br.mobile)}
                                className={`h-9 px-3 rounded-lg text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                                  isControl
                                    ? 'bg-[#DC2626] hover:bg-[#B91C1C]'
                                    : 'bg-[#064E3B] hover:bg-[#04392B]'
                                }`}
                              >
                                <Phone className="w-3.5 h-3.5 shrink-0" />
                                <span>{t.call}</span>
                              </a>
                            ) : (
                              <span
                                aria-disabled="true"
                                className="h-9 px-3 rounded-lg bg-slate-100 text-slate-400 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                              >
                                <Phone className="w-3.5 h-3.5 opacity-60 shrink-0" />
                                <span>{t.call}</span>
                              </span>
                            )}
                            {hasPhone ? (
                              <a
                                href={formatSmsHref(br.mobile)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>{t.sms}</span>
                              </a>
                            ) : (
                              <span
                                aria-disabled="true"
                                className="h-9 px-2.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>{t.sms}</span>
                              </span>
                            )}
                            {whatsappHref ? (
                              <a
                                href={whatsappHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-2.5 rounded-lg border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                                title="WhatsApp Message"
                                aria-label={`WhatsApp ${br.nameEn}`}
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">WhatsApp</span>
                              </a>
                            ) : !hasPhone ? (
                              <span
                                aria-disabled="true"
                                className="h-9 px-2.5 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">WA</span>
                              </span>
                            ) : null}
                            <button
                              type="button"
                              disabled={!hasPhone}
                              onClick={() => handleCopy(favKey, br.mobile)}
                              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-[#064E3B]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>{isCopied ? t.copied : t.copy}</span>
                            </button>
                            {adminMode && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBranchId(br.id);
                                    setAddingBranch(false);
                                  }}
                                  className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
                                  title={t.edit}
                                  aria-label={t.edit}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(favKey)}
                                  className="h-9 w-9 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 inline-flex items-center justify-center cursor-pointer"
                                  title={t.delete}
                                  aria-label={t.delete}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </div>
        </div>
      </div>

      {/* Dedicated Edit Unit Info / Map Location Modal */}
      {adminMode && editingUnitInfo && (
        <EditUnitLocationModal
          unit={unit}
          lang={lang}
          hasMapsKey={hasMapsKey}
          quotaExceeded={quotaExceeded}
          onClose={() => setEditingUnitInfo(false)}
          onSave={(updated) => {
            onUpdateUnit(updated);
            setEditingUnitInfo(false);
          }}
        />
      )}
    </ModalOverlay>
  );
}
