import { memo } from 'react';
import { getLegacyOverlayMarkup } from '../../legacy/markup.js';
import Modal from './Modal.jsx';

const overlays = getLegacyOverlayMarkup();

function ModalHost() {
  return overlays.map((markup, index) => (
    <Modal key={`legacy-overlay-${index}`} markup={markup} />
  ));
}

export default memo(ModalHost);
