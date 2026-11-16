import { memo } from 'react';
import LegacyMarkup from './LegacyMarkup.jsx';

function Navbar() {
  return <LegacyMarkup selector="header.topbar" />;
}

export default memo(Navbar);
