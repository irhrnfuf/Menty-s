import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function WelcomeSection() {
  return <LegacyMarkup selector="#dashboard > .welcome-row" />;
}

export default memo(WelcomeSection);
