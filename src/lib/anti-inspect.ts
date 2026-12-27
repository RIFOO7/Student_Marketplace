export function initAntiInspect(): void {
  if (!import.meta.env.PROD) return;

  const isEditableTarget = (target: EventTarget | null): boolean => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    if (target.isContentEditable) return true;
    return Boolean(target.closest('[data-allow-context]'));
  };

  // Disable right-click Inspect menu outside editable inputs
  document.addEventListener('contextmenu', (e) => {
    if (!isEditableTarget(e.target)) {
      e.preventDefault();
    }
  });

  // Block common browser DevTools & View Source shortcuts
  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    if (e.key === 'F12') {
      e.preventDefault();
      return;
    }

    if (ctrlOrMeta && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 'k')) {
      e.preventDefault();
      return;
    }

    // macOS DevTools shortcuts (Cmd + Option + I/J/C/U)
    if (e.metaKey && e.altKey && (key === 'i' || key === 'j' || key === 'c' || key === 'u')) {
      e.preventDefault();
      return;
    }

    // View Source / Save Page
    if (ctrlOrMeta && (key === 'u' || key === 's')) {
      e.preventDefault();
    }
  });

  // Silence internal console output in production
  const noop = () => {};
  try {
    console.log = noop;
    console.debug = noop;
    console.info = noop;
    console.warn = noop;
    console.table = noop;
    console.dir = noop;
  } catch {
    // ignore read-only console environments
  }
}
