import { memo } from 'react';
import { getLegacyMarkup } from '../../legacy/markup.js';

function LegacyMarkup({ selector }) {
  return <>{getLegacyMarkup(selector)}</>;
}

export default memo(LegacyMarkup);
