import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function StudentPortal() {
  return <LegacyMarkup selector="#student-portal" />;
}

export default memo(StudentPortal);
