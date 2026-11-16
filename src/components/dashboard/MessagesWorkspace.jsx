import { memo } from 'react';
import LegacyMarkup from '../common/LegacyMarkup.jsx';

function MessagesWorkspace() {
  return <LegacyMarkup selector="#messagesView" />;
}

export default memo(MessagesWorkspace);
