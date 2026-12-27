import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function CalendarWorkspace() {
  return <LegacyMarkup selector="#calendarView" />;
}

export default memo(CalendarWorkspace);
