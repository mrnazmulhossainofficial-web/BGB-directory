import { ArrowRightLeft, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { TEXT } from '../data/translations';
import type { Language, Unit, UnitAppointment } from '../types/directory';
import { getUnitName } from '../utils/formatters';
import { ModalOverlay } from './ModalOverlay';

interface TransferModalProps {
  appointment: UnitAppointment | null;
  units: Unit[];
  unitById: Record<string, Unit>;
  lang: Language;
  onClose: () => void;
  onConfirm: (payload: {
    appointmentId: string;
    toUnitId: string;
    newTitleEn?: string;
    newTitleBn?: string;
    orderRef: string;
    effectiveDate: string;
  }) => void;
}

export function TransferModal({
  appointment,
  units,
  unitById,
  lang,
  onClose,
  onConfirm,
}: TransferModalProps) {
  const t = TEXT[lang];
  const [toUnitId, setToUnitId] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    if (!appointment) return;
    const altUnit = units.find((u) => u.id !== appointment.unitId);
    setToUnitId(altUnit?.id ?? appointment.unitId);
    setNewTitleEn(appointment.titleEn);
    setOrderRef(
      `BGB/ADM/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 899)}`
    );
    setEffectiveDate(new Date().toISOString().slice(0, 10));
  }, [appointment, units]);

  if (!appointment) return null;

  const currentUnit = unitById[appointment.unitId];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toUnitId) return;
    onConfirm({
      appointmentId: appointment.id,
      toUnitId,
      newTitleEn: newTitleEn.trim() || undefined,
      newTitleBn: newTitleEn.trim() || undefined,
      orderRef: orderRef.trim() || 'BGB/ADM/ORDER',
      effectiveDate,
    });
  };

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="transfer-modal-title"
      paddingClass="p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-amber-50/50">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg bg-[#F59E0B] text-slate-950 inline-flex items-center justify-center shrink-0 mt-0.5">
              <ArrowRightLeft className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="transfer-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {t.transferModalTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {t.transferModalSub}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-600 inline-flex items-center justify-center cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
            <div className="font-semibold text-sm text-slate-900">
              {lang === 'bn' ? appointment.titleBn : appointment.titleEn}
            </div>
            <div className="text-[#064E3B] font-medium">
              {lang === 'bn' ? appointment.rankBn : appointment.rankEn} ·{' '}
              <span className="font-mono text-slate-600">{appointment.mobile}</span>
            </div>
            <div className="text-slate-600 pt-1">
              <span className="text-slate-400">{t.currentPosting}:</span>{' '}
              <strong className="text-slate-800">
                {getUnitName(currentUnit, lang)}
              </strong>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {t.newPosting} *
            </label>
            <select
              required
              value={toUnitId}
              onChange={(e) => setToUnitId(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#064E3B] focus:outline-none"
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
              Updated Title (optional)
            </label>
            <input
              type="text"
              value={newTitleEn}
              onChange={(e) => setNewTitleEn(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:border-[#064E3B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.orderRef}
              </label>
              <input
                type="text"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-xs focus:border-[#064E3B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.effectiveDate}
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-xs focus:border-[#064E3B] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold cursor-pointer"
            >
              {t.confirmTransfer}
            </button>
          </div>
        </form>
      </div>
    </ModalOverlay>
  );
}
