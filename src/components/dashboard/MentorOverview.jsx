import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';
import RecentActivities from './RecentActivities.jsx';
import DashboardMetrics from './DashboardMetrics.jsx';
import WelcomeSection from './WelcomeSection.jsx';

function MentorOverview() {
  return (
    <section className="content" id="dashboard">
      <WelcomeSection />
      <DashboardMetrics />
      <LegacyMarkup selector="#dashboard > .dashboard-grid" />
      <section className="bottom-grid" id="insights">
        <LegacyMarkup selector="#dashboard .progress-panel" />
        <RecentActivities />
      </section>
    </section>
  );
}

export default memo(MentorOverview);
