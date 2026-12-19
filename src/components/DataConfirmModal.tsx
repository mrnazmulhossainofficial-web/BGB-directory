import { AlertTriangle, Download, RotateCcw, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DirectoryBackupFile } from '../utils/backup';
import { ModalOverlay } from './ModalOverlay';

interface RestoreConfirmModalProps {
  backup: DirectoryBackupFile | null;
  fileName: string;
  onClose: () => void;
  onConfirm: (restoreAdminPin: boolean) => void;
}

export function RestoreConfirmModal({
  backup,
  fileName,
  onClose,
  onConfirm,
}: RestoreConfirmModalProps) {
  const [restorePin, setRestorePin] = useState(true);

  useEffect(() => {
    if (backup) {
      setRestorePin(true);
    }
  }, [backup]);

  if (!backup) return null;

  const formattedDate = backup.exportedAt
    ? (() => {
        const d = new Date(backup.exportedAt);
        return Number.isNaN(d.getTime())
          ? backup.exportedAt
          : d.toLocaleString('en-US', {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
      })()
    : 'Not specified';

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="restore-confirm-title"
      paddingClass="p-3 sm:p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#064E3B] text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/15 text-[#F59E0B] inline-flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2
                id="restore-confirm-title"
                className="text-base font-bold leading-tight"
              >
                Restore Directory Backup?
              </h2>
              <p className="text-xs text-emerald-100/85 truncate mt-0.5">
                {fileName || 'Uploaded JSON backup'}
              </p>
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
          <p className="text-xs text-slate-600 leading-relaxed">
            This will replace your current directory data saved in this browser with the contents of this backup file.
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2 text-slate-600">
              <span>Exported</span>
              <span className="font-medium text-slate-900">{formattedDate}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
              <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
                <div className="font-mono font-bold text-sm text-[#064E3B] tabular-nums">
                  {backup.data.units.length}
                </div>
                <div className="text-[11px] text-slate-500">Units</div>
              </div>
              <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
                <div className="font-mono font-bold text-sm text-[#064E3B] tabular-nums">
                  {backup.data.appointments.length}
                </div>
                <div className="text-[11px] text-slate-500">Appointments</div>
              </div>
              <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
                <div className="font-mono font-bold text-sm text-[#064E3B] tabular-nums">
                  {backup.data.branches.length}
                </div>
                <div className="text-[11px] text-slate-500">Branches</div>
              </div>
              <div className="bg-white rounded-lg border border-slate-200 px-3 py-2">
                <div className="font-mono font-bold text-sm text-[#DC2626] tabular-nums">
                  {backup.data.controlRooms.length}
                </div>
                <div className="text-[11px] text-slate-500">Emergency Desks</div>
              </div>
            </div>
          </div>

          {backup.data.adminPin && (
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50/70 border border-amber-200 cursor-pointer text-xs text-amber-950">
              <input
                type="checkbox"
                checked={restorePin}
                onChange={(e) => setRestorePin(e.target.checked)}
                className="mt-0.5 rounded border-amber-400 text-[#064E3B] focus:ring-[#064E3B]"
              />
              <span>
                Also restore the saved Admin PIN from this backup file. (Uncheck to keep your current PIN.)
              </span>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onConfirm(Boolean(backup.data.adminPin && restorePin))}
              className="h-10 px-4 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Confirm & Restore</span>
            </button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}

interface ResetConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportFirst: () => void;
  onConfirmReset: () => void;
}

export function ResetConfirmModal({
  isOpen,
  onClose,
  onExportFirst,
  onConfirmReset,
}: ResetConfirmModalProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAcknowledged(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <ModalOverlay
      layer="nested"
      ariaLabelledBy="reset-confirm-title"
      paddingClass="p-3 sm:p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl border border-red-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#DC2626] text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-white/15 inline-flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <div>
              <h2
                id="reset-confirm-title"
                className="text-base font-bold leading-tight"
              >
                Reset Directory to Default?
              </h2>
              <p className="text-xs text-red-100 mt-0.5">
                This action cannot be undone without a backup.
              </p>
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
          <p className="text-xs text-slate-700 leading-relaxed">
            Resetting clears browser <span className="font-mono font-semibold">localStorage</span> and restores the original 100-unit default BGB structure. All custom edits, phone numbers, GPS pins, emergency desks, favorites, transfer logs, and any custom Admin PIN (back to <span className="font-mono font-semibold">1234</span>) will be replaced.
          </p>

          <button
            type="button"
            onClick={onExportFirst}
            className="w-full h-9 px-3 rounded-lg border border-[#064E3B]/25 bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#064E3B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download JSON Backup First</span>
          </button>

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50/70 border border-red-200 cursor-pointer text-xs text-red-950">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 rounded border-red-400 text-[#DC2626] focus:ring-[#DC2626]"
            />
            <span>
              I understand this will permanently overwrite all saved changes in this browser.
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!acknowledged}
              onClick={onConfirmReset}
              className="h-10 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Default</span>
            </button>
          </div>
        </div>
      </div>
    </ModalOverlay>
  );
}
