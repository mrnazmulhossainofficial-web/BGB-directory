import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ModalOverlay } from './ModalOverlay';

interface AdminPinModalProps {
  mode: 'verify' | 'change' | null;
  currentPin: string;
  onClose: () => void;
  onVerified: () => void;
  onPinChanged: (newPin: string) => void;
}

export function AdminPinModal({
  mode,
  currentPin,
  onClose,
  onVerified,
  onPinChanged,
}: AdminPinModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mode) return;
    setPinInput('');
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setShowPin(false);
    setError(null);
  }, [mode]);

  if (!mode) return null;

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === currentPin) {
      setError(null);
      onVerified();
    } else {
      setError('Incorrect PIN! Please try again.');
      setPinInput('');
    }
  };

  const handleChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (oldPin.trim() !== currentPin) {
      setError('Current PIN is incorrect.');
      return;
    }
    const cleanedNew = newPin.trim();
    if (!/^\d{4,8}$/.test(cleanedNew)) {
      setError('New PIN must be 4 to 8 digits.');
      return;
    }
    if (cleanedNew !== confirmPin.trim()) {
      setError('New PIN and confirmation do not match.');
      return;
    }
    setError(null);
    onPinChanged(cleanedNew);
  };

  return (
    <ModalOverlay
      layer="base"
      ariaLabelledBy="admin-pin-modal-title"
      paddingClass="p-4"
      onClose={onClose}
    >
      <div
        className="w-full max-w-sm max-h-[92%] overflow-y-auto clean-scroll overscroll-contain bg-white rounded-2xl shadow-xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#064E3B] text-white inline-flex items-center justify-center shrink-0">
              {mode === 'verify' ? (
                <Lock className="w-4 h-4" />
              ) : (
                <KeyRound className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <h2
                id="admin-pin-modal-title"
                className="text-base font-bold text-slate-900 truncate"
              >
                {mode === 'verify' ? 'Admin PIN Verification' : 'Change Admin PIN'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {mode === 'verify'
                  ? 'Enter your secret PIN to unlock Admin Mode'
                  : 'Update the PIN used to unlock Admin Mode'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200/70 text-slate-500 hover:text-slate-900 inline-flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'verify' ? (
          <form onSubmit={handleVerifySubmit} className="p-5 space-y-4">
            <div>
              <label
                htmlFor="admin-pin-input"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Admin PIN
              </label>
              <div className="relative">
                <input
                  id="admin-pin-input"
                  autoFocus
                  required
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="off"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter PIN"
                  className={`w-full h-11 pl-3.5 pr-10 rounded-lg border font-mono text-base tracking-[0.25em] tabular-nums focus:outline-none transition-colors ${
                    error
                      ? 'border-red-400 bg-red-50/40 text-red-900 focus:border-red-500'
                      : 'border-slate-200 text-slate-900 focus:border-[#064E3B]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {error ? (
                <p className="mt-2 text-xs font-semibold text-red-600">{error}</p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Demo PIN: <span className="font-mono text-slate-600">1234</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Unlock Admin</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleChangeSubmit} className="p-5 space-y-3.5">
            {error && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Current PIN
              </label>
              <input
                autoFocus
                required
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={oldPin}
                onChange={(e) => {
                  setOldPin(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter current PIN"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm tracking-[0.2em] tabular-nums focus:border-[#064E3B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                New PIN (4–8 digits)
              </label>
              <input
                required
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={8}
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter new PIN"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm tracking-[0.2em] tabular-nums focus:border-[#064E3B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Confirm New PIN
              </label>
              <input
                required
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={8}
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Re-enter new PIN"
                className="w-full h-10 px-3 rounded-lg border border-slate-200 font-mono text-sm tracking-[0.2em] tabular-nums focus:border-[#064E3B] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-sm font-semibold cursor-pointer"
              >
                Update PIN
              </button>
            </div>
          </form>
        )}
      </div>
    </ModalOverlay>
  );
}
