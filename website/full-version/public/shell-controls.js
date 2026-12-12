// The shell starts as ordinary links and server-rendered markup.
// Enhance only attributes and native dialogs. The page and its form values stay mounted.
(() => {
  const appearanceKey = 'cp-shell-appearance';
  const isAppearance = value => ['system', 'light', 'dark'].includes(value);

  function updateSelection() {
    const selected = document.documentElement.dataset.theme || 'system';
    for (const control of document.querySelectorAll('[data-shell-mode]')) {
      control.setAttribute('aria-pressed', String(control.dataset.shellMode === selected));
    }
  }

  function setAppearance(mode) {
    if (!isAppearance(mode)) return;
    if (mode === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode;
    try {
      if (mode === 'system') sessionStorage.removeItem(appearanceKey);
      else sessionStorage.setItem(appearanceKey, mode);
    } catch {
      // The preference still applies in the current document.
    }
    updateSelection();
  }

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element) || event.defaultPrevented) return;

    const mode = event.target.closest('[data-shell-mode]');
    if (mode) {
      setAppearance(mode.dataset.shellMode);
      return;
    }

    const close = event.target.closest('[data-dialog-close]');
    if (close) {
      close.closest('dialog')?.close();
      return;
    }

    const language = event.target.closest('a[data-shell-language]');
    if (language) {
      const equivalent = new URL(language.href);
      equivalent.search = location.search;
      equivalent.hash = location.hash;
      language.href = equivalent.href;
      return;
    }

    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const trigger = event.target.closest('[data-shell-dialog]');
    if (!trigger) return;
    const dialog = document.getElementById(trigger.dataset.shellDialog);
    if (!(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function' || dialog.open) return;
    event.preventDefault();
    dialog.showModal();
    dialog.querySelector('[data-dialog-close]')?.focus();
  });

  updateSelection();
})();
