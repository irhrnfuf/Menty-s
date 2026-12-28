/**
 * Universal Animated Editorial Popover Enhancer for Native <select> Elements.
 * Replaces OS-default blue select menus across Student, Mentor, and Dean views
 * with a custom animated popover anchored to the trigger, while keeping the
 * underlying <select> synced and firing native `change` events.
 */

const CHECK_SVG = `<svg class="menty-esel-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;
const CHEVRON_SVG = `<svg class="menty-esel-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

let activePopover = null;

function closeActivePopover() {
  if (!activePopover) return;
  const { menu, trigger, wrap } = activePopover;
  menu.remove();
  trigger.setAttribute('aria-expanded', 'false');
  wrap.classList.remove('is-open');
  activePopover = null;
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
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  if (select.getAttribute('aria-label')) {
    trigger.setAttribute('aria-label', select.getAttribute('aria-label'));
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

  trigger.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (activePopover && activePopover.select === select) {
      closeActivePopover();
      return;
    }
    closeActivePopover();

    const menu = document.createElement('div');
    menu.className = 'menty-esel-menu';
    menu.setAttribute('role', 'listbox');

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
        closeActivePopover();
        select.dispatchEvent(new Event('change', { bubbles: true }));
        select.dispatchEvent(new Event('input', { bubbles: true }));
        trigger.focus();
      });

      menu.appendChild(item);
    });

    document.body.appendChild(menu);

    // Position fixed relative to trigger with viewport bounds check
    const rect = trigger.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const minW = Math.max(rect.width, 176);
    menu.style.minWidth = `${Math.round(minW)}px`;

    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < Math.min(menuRect.height + 16, 240) && rect.top > spaceBelow;
    const left = Math.min(
      Math.max(8, rect.right - Math.max(minW, menuRect.width)),
      window.innerWidth - Math.max(minW, menuRect.width) - 8
    );

    if (openUp) {
      menu.style.bottom = `${Math.round(window.innerHeight - rect.top + 6)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.transformOrigin = 'bottom right';
    } else {
      menu.style.top = `${Math.round(rect.bottom + 6)}px`;
      menu.style.left = `${Math.round(left)}px`;
      menu.style.transformOrigin = 'top right';
    }

    trigger.setAttribute('aria-expanded', 'true');
    wrap.classList.add('is-open');
    activePopover = { select, menu, trigger, wrap };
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
      const trig = activePopover.trigger;
      closeActivePopover();
      trig?.focus();
    }
  });

  window.addEventListener('scroll', closeActivePopover, true);
  window.addEventListener('resize', closeActivePopover);
  setInterval(scan, 750);
}
