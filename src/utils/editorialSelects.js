/**
 * Universal Animated Editorial Popover Enhancer for Native <select> Elements.
 * Replaces OS-default blue select menus across Student, Mentor, and Dean views
 * with a custom animated popover anchored to the trigger, while keeping the
 * underlying <select> synced, firing native `change` events, and preserving
 * full keyboard & screen-reader accessibility.
 */

const CHECK_SVG = `<svg class="menty-esel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
const CHEVRON_SVG = `<svg class="menty-esel-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

let activePopover = null;
let eselIdCounter = 0;

function closeActivePopover({ restoreFocus = false } = {}) {
  if (!activePopover) return;
  const { menu, trigger, wrap } = activePopover;
  menu.remove();
  trigger.setAttribute('aria-expanded', 'false');
  wrap.classList.remove('is-open');
  activePopover = null;
  if (restoreFocus) {
    trigger.focus();
  }
}

function getSelectedLabel(select) {
  const opt = select.options[select.selectedIndex];
  return opt ? opt.textContent.trim() : '';
}

function enhanceSelect(select) {
  if (!select || select.dataset.eselEnhanced === 'true' || select.dataset.nativeSelect === 'true') {
    return;
  }
  if (select.multiple || select.size > 1) return;

  // Capture the original <select>'s computed box metrics BEFORE hiding it so
  // absolute-positioned leading icons (e.g. graduation cap) never overlap the label!
  const cs = window.getComputedStyle(select);
  const origPadLeft = parseFloat(cs.paddingLeft) || 0;
  const origHeight = parseFloat(cs.height) || 34;
  const origFontSize = cs.fontSize || '13px';
  const origFontWeight = cs.fontWeight || '500';
  const origBorderWidth = parseFloat(cs.borderTopWidth) || 0;
  const origBorderRadius = cs.borderRadius || '8px';
  const origBg = cs.backgroundColor;

  select.dataset.eselEnhanced = 'true';
  select.classList.add('menty-esel-native');
  select.setAttribute('tabindex', '-1');
  select.setAttribute('aria-hidden', 'true');

  const wrap = document.createElement('span');
  wrap.className = 'menty-esel';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'menty-esel-trigger';
  trigger.id = `menty-esel-trigger-${++eselIdCounter}`;
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');

  // Preserve aria-label, aria-labelledby, and associated <label for="..."> elements
  if (select.getAttribute('aria-label')) {
    trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
  }
  const labelledByIds = [];
  if (select.getAttribute('aria-labelledby')) {
    labelledByIds.push(select.getAttribute('aria-labelledby'));
  }
  const associatedLabels = select.labels ? Array.from(select.labels) : [];
  associatedLabels.forEach((lbl) => {
    if (!lbl.id) {
      lbl.id = `menty-esel-label-${++eselIdCounter}`;
    }
    if (!labelledByIds.includes(lbl.id)) {
      labelledByIds.push(lbl.id);
    }
    if (lbl.htmlFor === select.id && select.id) {
      lbl.htmlFor = trigger.id;
    }
  });
  if (labelledByIds.length > 0) {
    trigger.setAttribute('aria-labelledby', labelledByIds.join(' '));
  }

  // Mirror original padding/box so leading icons & standalone selects align cleanly
  if (origPadLeft > 12) {
    trigger.style.paddingLeft = `${Math.round(origPadLeft)}px`;
  } else if (origBorderWidth > 0) {
    trigger.style.paddingLeft = '12px';
  }
  trigger.style.paddingRight = '10px';
  if (origHeight >= 28 && origHeight <= 48) {
    trigger.style.height = `${Math.round(origHeight)}px`;
  }
  trigger.style.fontSize = origFontSize;
  trigger.style.fontWeight = origFontWeight;
  if (origBorderWidth > 0) {
    trigger.style.border = `${origBorderWidth}px solid ${cs.borderTopColor}`;
    trigger.style.borderRadius = origBorderRadius;
    if (origBg && origBg !== 'rgba(0, 0, 0, 0)' && origBg !== 'transparent') {
      trigger.style.backgroundColor = origBg;
    }
  }

  // Hide any duplicate static chevron sibling inside the same wrapper
  const siblingChevron = select.parentElement?.querySelector('.select-chevron, .persona-chevron, svg.lucide-chevron-down');
  if (siblingChevron && !wrap.contains(siblingChevron)) {
    siblingChevron.style.display = 'none';
  }

  const valueSpan = document.createElement('span');
  valueSpan.className = 'menty-esel-value';
  valueSpan.textContent = getSelectedLabel(select);

  trigger.appendChild(valueSpan);
  trigger.insertAdjacentHTML('beforeend', CHEVRON_SVG);

  wrap.appendChild(trigger);
  select.insertAdjacentElement('afterend', wrap);

  const syncLabel = () => {
    valueSpan.textContent = getSelectedLabel(select);
    trigger.disabled = Boolean(select.disabled);
  };

  // Sync when underlying <select> changes programmatically or via options mutation
  select.addEventListener('change', syncLabel);
  const optObserver = new MutationObserver(syncLabel);
  optObserver.observe(select, { childList: true, subtree: true, attributes: true });
  syncLabel();

  // Intercept direct .value setter via lightweight poll when visible
  let lastVal = select.value;
  const syncIfChanged = () => {
    if (!select.isConnected) return;
    if (select.value !== lastVal) {
      lastVal = select.value;
      syncLabel();
    }
  };
  select._eselSync = syncIfChanged;

  const openPopover = ({ focusSelected = false, initialEdge = null } = {}) => {
    if (trigger.disabled) return;
    closeActivePopover();

    const menu = document.createElement('div');
    menu.className = 'menty-esel-menu';
    menu.setAttribute('role', 'listbox');

    const enabledButtons = [];
    let selectedBtn = null;

    const options = Array.from(select.options);
    options.forEach((opt, idx) => {
      if (opt.hidden) return;
      const item = document.createElement('button');
      item.type = 'button';
      const isSelected = idx === select.selectedIndex;
      item.className = `menty-esel-option${isSelected ? ' is-active' : ''}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      item.disabled = Boolean(opt.disabled);

      const lbl = document.createElement('span');
      lbl.className = 'menty-esel-opt-label';
      lbl.textContent = opt.textContent.trim();
      item.appendChild(lbl);
      item.insertAdjacentHTML('beforeend', CHECK_SVG);

      item.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        select.selectedIndex = idx;
        lastVal = select.value;
        syncLabel();
        closeActivePopover({ restoreFocus: true });
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('input', { bubbles: true }));
      });

      if (!item.disabled) {
        enabledButtons.push(item);
        if (isSelected) selectedBtn = item;
      }

      menu.appendChild(item);
    });

    // Full keyboard navigation inside the open listbox menu
    menu.addEventListener('keydown', (ev) => {
      if (!enabledButtons.length) return;
      const currentIdx = enabledButtons.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        const next = currentIdx < 0 ? 0 : (currentIdx + 1) % enabledButtons.length;
        enabledButtons[next]?.focus();
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        const prev = currentIdx <= 0 ? enabledButtons.length - 1 : currentIdx - 1;
        enabledButtons[prev]?.focus();
      } else if (ev.key === 'Home') {
        ev.preventDefault();
        enabledButtons[0]?.focus();
      } else if (ev.key === 'End') {
        ev.preventDefault();
        enabledButtons[enabledButtons.length - 1]?.focus();
      } else if (ev.key === 'Tab') {
        closeActivePopover();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeActivePopover({ restoreFocus: true });
      }
    });

    document.body.appendChild(menu);

    // Position fixed relative to trigger using actual menu height & viewport bounds
    const rect = trigger.getBoundingClientRect();
    const minW = Math.max(rect.width, 176);
    menu.style.minWidth = `${Math.round(minW)}px`;
    const menuRect = menu.getBoundingClientRect();

    const gap = 6;
    const edgePad = 8;
    const spaceBelow = window.innerHeight - rect.bottom - gap - edgePad;
    const spaceAbove = rect.top - gap - edgePad;
    const neededHeight = menuRect.height;
    const openUp = spaceBelow < neededHeight && spaceAbove > spaceBelow;
    const availableSpace = Math.max(80, Math.floor(openUp ? spaceAbove : spaceBelow));
    if (neededHeight > availableSpace) {
      menu.style.maxHeight = `${availableSpace}px`;
    }

    const finalW = Math.max(minW, menuRect.width);
    const left = Math.min(
      Math.max(edgePad, rect.right - finalW),
      window.innerWidth - finalW - edgePad
    );

    if (openUp) {
      menu.style.bottom = `${Math.round(window.innerHeight - rect.top + gap)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.transformOrigin = 'bottom right';
    } else {
      menu.style.top = `${Math.round(rect.bottom + gap)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.transformOrigin = 'top right';
    }

    trigger.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-open');
    activePopover = { select, menu, trigger, wrap };

    if (focusSelected && enabledButtons.length > 0) {
      const targetBtn =
        initialEdge === 'first'
          ? enabledButtons[0]
          : initialEdge === 'last'
            ? enabledButtons[enabledButtons.length - 1]
            : selectedBtn || enabledButtons[0];
      targetBtn?.focus();
    }
  };

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (activePopover && activePopover.select === select) {
      closeActivePopover({ restoreFocus: true });
      return;
    }
    openPopover({ focusSelected: true });
  });

  trigger.addEventListener('keydown', (e) => {
    if (trigger.disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (activePopover && activePopover.select === select) {
        closeActivePopover({ restoreFocus: true });
      } else {
        openPopover({
          focusSelected: true,
          initialEdge: e.key === 'ArrowUp' ? 'last' : null
        });
      }
    } else if (e.key === 'Home') {
      e.preventDefault();
      openPopover({ focusSelected: true, initialEdge: 'first' });
    } else if (e.key === 'End') {
      e.preventDefault();
      openPopover({ focusSelected: true, initialEdge: 'last' });
    }
  });
}

export function initEditorialSelects() {
  if (typeof document === 'undefined' || window.__mentyEditorialSelectsInit) return;
  window.__mentyEditorialSelectsInit = true;

  const scan = () => {
    document.querySelectorAll('select').forEach((sel) => {
      if (sel.dataset.eselEnhanced === 'true') {
        sel._eselSync?.();
      } else {
        enhanceSelect(sel);
      }
    });
  };

  scan();

  let rafPending = false;
  const scheduleScan = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      scan();
    });
  };

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.body, { childList: true, subtree: true });

  document.addEventListener('click', (e) => {
    if (activePopover && !activePopover.menu.contains(e.target) && !activePopover.wrap.contains(e.target)) {
      closeActivePopover();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activePopover) {
      closeActivePopover({ restoreFocus: true });
    }
  });

  // Ignore scroll events originating inside the open popover menu itself
  window.addEventListener(
    'scroll',
    (e) => {
      if (!activePopover) return;
      if (e.target instanceof Node && activePopover.menu.contains(e.target)) return;
      closeActivePopover();
    },
    true
  );
  window.addEventListener('resize', () => closeActivePopover());
  setInterval(scan, 750);
}
