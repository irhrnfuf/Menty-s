export default function DashboardCard({
  color,
  icon,
  modal,
  title,
  label,
  footnote,
  children
}) {
  return (
    <article
      className="stat-card"
      data-metric-modal={modal}
      role="button"
      tabIndex={0}
      title={title}
    >
      <div className={`stat-icon ${color}`}>
        <i data-lucide={icon}></i>
      </div>
      <div className="stat-card-content">
        <p>{label}</p>
        <h2>{children}</h2>
        <small>{footnote}</small>
      </div>
      <span className="card-expand-badge" aria-hidden="true">
        <i data-lucide="maximize-2"></i>
      </span>
    </article>
  );
}
