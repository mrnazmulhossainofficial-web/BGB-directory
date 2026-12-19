import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
    >
      <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#064E3B] text-white text-sm font-medium shadow-lg border border-emerald-700/40 whitespace-nowrap">
        <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
        <span>{message}</span>
      </div>
    </div>
  );
}
