'use client';

import {
  Children,
  cloneElement,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform
} from 'motion/react';

const DEFAULT_MAGNIFICATION = 44;
const DEFAULT_BASE_SIZE = 34;
const DEFAULT_DISTANCE = 108;
const DEFAULT_SPRING = { mass: 0.1, stiffness: 190, damping: 15 };

const DockContext = createContext(undefined);

function useDock() {
  const ctx = useContext(DockContext);
  if (!ctx) {
    throw new Error('Dock subcomponents must be used inside <Dock>.');
  }
  return ctx;
}

export function Dock({
  children,
  className = '',
  orientation = 'vertical',
  spring = DEFAULT_SPRING,
  magnification = DEFAULT_MAGNIFICATION,
  baseSize = DEFAULT_BASE_SIZE,
  distance = DEFAULT_DISTANCE,
  expanded = false
}) {
  const mousePos = useMotionValue(Infinity);
  const isHovered = useMotionValue(0);
  const prefersReduced = useReducedMotion();
  const isVertical = orientation === 'vertical';

  const handleMouseMove = (e) => {
    if (prefersReduced || expanded) return;
    isHovered.set(1);
    mousePos.set(isVertical ? e.clientY : e.clientX);
  };

  const handleMouseLeave = () => {
    isHovered.set(0);
    mousePos.set(Infinity);
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`msd-dock ${isVertical ? 'is-vertical' : 'is-horizontal'} ${expanded ? 'is-expanded' : ''} ${className}`}
      role="toolbar"
      aria-orientation={orientation}
    >
      <DockContext.Provider
        value={{
          mousePos,
          spring,
          distance,
          magnification: prefersReduced || expanded ? baseSize : magnification,
          baseSize,
          isVertical,
          expanded
        }}
      >
        {children}
      </DockContext.Provider>
    </motion.div>
  );
}

export function DockItem({
  children,
  className = '',
  onClick,
  onKeyDown,
  onPointerDown,
  active = false,
  badge = null,
  ariaLabel,
  title,
  dataAttributes = {}
}) {
  const ref = useRef(null);
  const { distance, magnification, baseSize, mousePos, spring, isVertical, expanded } = useDock();
  const isHovered = useMotionValue(0);

  const mouseDistance = useTransform(mousePos, (val) => {
    const domRect = ref.current?.getBoundingClientRect();
    if (!domRect || !Number.isFinite(val)) return Infinity;
    const center = isVertical
      ? domRect.top + domRect.height / 2
      : domRect.left + domRect.width / 2;
    return val - center;
  });

  const sizeTransform = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseSize, magnification, baseSize]
  );

  const animatedSize = useSpring(sizeTransform, spring);

  const style = expanded
    ? { height: baseSize, width: '100%' }
    : { width: animatedSize, height: animatedSize };

  return (
    <motion.button
      ref={ref}
      type="button"
      style={style}
      onHoverStart={() => isHovered.set(1)}
      onHoverEnd={() => isHovered.set(0)}
      onFocus={() => isHovered.set(1)}
      onBlur={() => isHovered.set(0)}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      className={`msd-item ${active ? 'is-active' : ''} ${expanded ? 'is-expanded' : ''} ${className}`}
      aria-label={ariaLabel}
      aria-current={active ? 'page' : undefined}
      {...dataAttributes}
    >
      {Children.map(children, (child) =>
        child ? cloneElement(child, { animatedSize, isHovered, isVertical, expanded }) : null
      )}
      {badge ? (
        <span className="msd-badge" aria-label={`${badge} unread`}>
          {badge}
        </span>
      ) : null}
    </motion.button>
  );
}

export function DockLabel({ children, className = '', isHovered, isVertical = true, expanded = false }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!isHovered) return undefined;
    const unsubscribe = isHovered.on('change', (latest) => {
      setIsVisible(latest === 1);
    });
    return () => unsubscribe();
  }, [isHovered]);

  if (expanded) {
    return <span className={`msd-inline-label ${className}`}>{children}</span>;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.span
          initial={{ opacity: 0, x: isVertical ? -6 : 0, y: isVertical ? 0 : 4, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: isVertical ? -4 : 0, y: isVertical ? 0 : 2, scale: 0.97 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className={`msd-label ${isVertical ? 'is-vertical' : 'is-horizontal'} ${className}`}
          role="tooltip"
        >
          {children}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function DockIcon({ children, className = '', animatedSize, expanded = false }) {
  const iconSize = useTransform(animatedSize, (val) => Math.max(16, Math.min(23, val * 0.5)));

  if (expanded) {
    return (
      <span className={`msd-icon is-expanded ${className}`} aria-hidden="true">
        {children}
      </span>
    );
  }

  return (
    <motion.span
      style={{ width: iconSize, height: iconSize }}
      className={`msd-icon ${className}`}
      aria-hidden="true"
    >
      {children}
    </motion.span>
  );
}
