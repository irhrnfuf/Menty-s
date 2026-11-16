import { memo } from 'react';
import LegacyMarkup from './LegacyMarkup.jsx';

function Sidebar() {
  return <LegacyMarkup selector="#sidebar" />;
}

export default memo(Sidebar);
