import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function InsightsWorkspace() {
  return <LegacyMarkup selector="#insightsView" />;
}

export default memo(InsightsWorkspace);
