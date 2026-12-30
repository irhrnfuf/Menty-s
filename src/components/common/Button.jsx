export default function Button({
  ref,
  children,
  className = '',
  type = 'button',
  disabled = false,
  onClick
}) {
  return (
    <button ref={ref} className={className} type={type} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}
