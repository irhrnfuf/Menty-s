import { memo } from 'react';
import DashboardCard from './DashboardCard.jsx';

function DashboardMetrics() {
  return (
    <section className="stat-grid" aria-label="Student metrics">
      <DashboardCard
        color="tone-accent"
        icon="users"
        modal="active-mentees"
        title="Click to view full cohort roster"
        label="Active mentees"
        footnote="from last month"
      >
        32 <span className="positive">+2</span>
      </DashboardCard>
      <DashboardCard
        color="coral"
        icon="alert-triangle"
        modal="need-attention"
        title="Click to triage students needing attention"
        label="Need attention"
        footnote="3 more than last week"
      >
        6 <span className="attention">View</span>
      </DashboardCard>
      <DashboardCard
        color="amber"
        icon="clock"
        modal="meetings-today"
        title="Click to view today's schedule timeline"
        label="Meetings today"
        footnote="2 completed"
      >
        4 <span className="neutral">/ 6</span>
      </DashboardCard>
      <DashboardCard
        color="mint"
        icon="trending-up"
        modal="average-attendance"
        title="Click to view attendance analytics"
        label="Average attendance"
        footnote="across your mentees"
      >
        86<span>%</span> <span className="positive">↑ 4.2%</span>
      </DashboardCard>
    </section>
  );
}

export default memo(DashboardMetrics);
