import { parseLegacyMarkup } from '../../legacy/markup.js';

export default function Modal({ markup }) {
  return <>{parseLegacyMarkup(markup)}</>;
}
