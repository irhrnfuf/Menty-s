import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function RecentActivities() {
  return <LegacyMarkup selector="#dashboard .activity-panel" />;
}

export default memo(RecentActivities);
