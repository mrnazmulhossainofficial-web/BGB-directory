import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

type StackEntry = {
  id: symbol;
  onClose: () => void;
};

const modalStack: StackEntry[] = [];
let keyListenerAttached = false;

interface SavedLockState {
  scrollY: number;
  htmlOverflow: string;
  htmlHeight: string;
  bodyOverflow: string;
  bodyHeight: string;
  rootPosition: string;
  rootTop: string;
  rootLeft: string;
  rootRight: string;
  rootWidth: string;
  rootHeight: string;
  rootOverflow: string;
}

let savedLockState: SavedLockState | null = null;

function handleGlobalKeyDown(e: KeyboardEvent) {
  if (e.key !== 'Escape' || e.defaultPrevented || modalStack.length === 0) return;
  const top = modalStack[modalStack.length - 1];
  e.preventDefault();
  e.stopPropagation();
  top.onClose();
}

function syncBackgroundLock() {
  const htmlEl = document.documentElement;
  const bodyEl = document.body;
  const rootEl = document.getElementById('root');

  if (modalStack.length > 0) {
    if (savedLockState === null) {
      const scrollY =
        window.scrollY ||
        window.pageYOffset ||
        htmlEl.scrollTop ||
        bodyEl.scrollTop ||
        0;

      savedLockState = {
        scrollY,
        htmlOverflow: htmlEl.style.overflow,
        htmlHeight: htmlEl.style.height,
        bodyOverflow: bodyEl.style.overflow,
        bodyHeight: bodyEl.style.height,
        rootPosition: rootEl?.style.position ?? '',
        rootTop: rootEl?.style.top ?? '',
        rootLeft: rootEl?.style.left ?? '',
        rootRight: rootEl?.style.right ?? '',
        rootWidth: rootEl?.style.width ?? '',
        rootHeight: rootEl?.style.height ?? '',
        rootOverflow: rootEl?.style.overflow ?? '',
      };

      // Lock both <html> and <body> and freeze #root at the exact scroll offset
      // so background cards can never scroll or bleed past the modal backdrop on
      // mobile browsers, desktop-mode phones, or tall iframes.
      htmlEl.style.overflow = 'hidden';
      htmlEl.style.height = '100%';
      bodyEl.style.overflow = 'hidden';
      bodyEl.style.height = '100%';

      if (rootEl) {
        rootEl.style.position = 'fixed';
        rootEl.style.top = `-${scrollY}px`;
        rootEl.style.left = '0';
        rootEl.style.right = '0';
        rootEl.style.width = '100%';
        rootEl.setAttribute('inert', '');
        rootEl.setAttribute('aria-hidden', 'true');
      }
    }

    if (!keyListenerAttached) {
      window.addEventListener('keydown', handleGlobalKeyDown);
      keyListenerAttached = true;
    }
  } else {
    if (savedLockState !== null) {
      const restore = savedLockState;
      savedLockState = null;

      if (rootEl) {
        rootEl.style.position = restore.rootPosition;
        rootEl.style.top = restore.rootTop;
        rootEl.style.left = restore.rootLeft;
        rootEl.style.right = restore.rootRight;
        rootEl.style.width = restore.rootWidth;
        rootEl.style.height = restore.rootHeight;
        rootEl.style.overflow = restore.rootOverflow;
        rootEl.removeAttribute('inert');
        rootEl.removeAttribute('aria-hidden');
      }

      htmlEl.style.overflow = restore.htmlOverflow;
      htmlEl.style.height = restore.htmlHeight;
      bodyEl.style.overflow = restore.bodyOverflow;
      bodyEl.style.height = restore.bodyHeight;

      window.scrollTo({
        top: restore.scrollY,
        behavior: 'instant' as ScrollBehavior,
      });
    }

    if (keyListenerAttached) {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      keyListenerAttached = false;
    }
  }
}

interface ModalOverlayProps {
  /** 'base' = z-50 (primary modals); 'nested' = z-[60] (modals opened on top of another modal). */
  layer?: 'base' | 'nested';
  /** Accessible label id matching the modal heading. */
  ariaLabelledBy?: string;
  /** Padding around modal box. */
  paddingClass?: string;
  /** Called when user presses Escape or clicks directly on the dark backdrop. */
  onClose: () => void;
  children: ReactNode;
}

/**
 * Full-screen portal modal overlay that strictly covers the entire viewport
 * (without dvh height caps that can clip short on mobile desktop-mode viewports),
 * freezes #root at the current scroll position, traps focus, and dispatches
 * Escape only to the top-most open modal.
 */
export function ModalOverlay({
  layer = 'base',
  ariaLabelledBy,
  paddingClass = 'p-2 sm:p-4',
  onClose,
  children,
}: ModalOverlayProps) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const startedOnBackdropRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const entry: StackEntry = {
      id: Symbol('modal'),
      onClose: () => onCloseRef.current(),
    };
    modalStack.push(entry);
    syncBackgroundLock();

    const rafId = window.requestAnimationFrame(() => {
      const container = dialogRef.current;
      if (container && !container.contains(document.activeElement)) {
        container.focus({ preventScroll: true });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      const idx = modalStack.findIndex((item) => item.id === entry.id);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
      syncBackgroundLock();

      if (
        previouslyFocused &&
        previouslyFocused.isConnected &&
        modalStack.length === 0
      ) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, []);

  const zIndexClass = layer === 'nested' ? 'z-[60]' : 'z-50';

  const overlay = (
    <div
      className={`fixed inset-0 ${zIndexClass} overflow-hidden`}
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
      }}
    >
      {/* Dedicated full-bleed dark backdrop — completely independent of modal flex layout */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/70 backdrop-blur-xs"
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
        }}
      />

      {/* Modal positioning wrapper */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        className={`relative z-10 w-full h-full flex items-center justify-center ${paddingClass} overflow-hidden overscroll-contain focus:outline-none`}
        onMouseDown={(e) => {
          startedOnBackdropRef.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (startedOnBackdropRef.current && e.target === e.currentTarget) {
            onCloseRef.current();
          }
          startedOnBackdropRef.current = false;
        }}
      >
        <div
          className="contents"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
