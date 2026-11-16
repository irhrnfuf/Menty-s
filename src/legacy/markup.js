import { createElement } from 'react';
import parse, { attributesToProps, domToReact } from 'html-react-parser';
import workspaceHtml from '../workspace.html?raw';

const sourceDocument = new DOMParser().parseFromString(workspaceHtml, 'text/html');
sourceDocument.querySelectorAll('script').forEach((script) => script.remove());

const reactParserOptions = {
  replace(node) {
    if (node.type !== 'tag' || node.name !== 'select') return undefined;

    const selectedOptions = node.children.filter(
      (child) => child.type === 'tag' && child.name === 'option' && child.attribs.selected !== undefined
    );
    const selectedValues = selectedOptions.map((option) => option.attribs.value ?? option.children
      .filter((child) => child.type === 'text')
      .map((child) => child.data)
      .join(''));

    node.children.forEach((child) => {
      if (child.type === 'tag' && child.name === 'option') {
        delete child.attribs.selected;
      }
    });

    const props = attributesToProps(node.attribs);
    if (selectedValues.length) {
      props.defaultValue = node.attribs.multiple !== undefined ? selectedValues : selectedValues[0];
    }

    return createElement('select', props, domToReact(node.children, reactParserOptions));
  }
};

export function getLegacyMarkup(selector) {
  const element = sourceDocument.querySelector(selector);
  if (!element) {
    throw new Error(`The original Menty markup was not found for "${selector}".`);
  }
  return parseLegacyMarkup(element.outerHTML);
}

export function parseLegacyMarkup(markup) {
  return parse(markup, reactParserOptions);
}

export function getLegacyOverlayMarkup() {
  return Array.from(sourceDocument.body.children)
    .filter((element) => !element.matches('.auth-wrapper, .app-shell'))
    .map((element) => element.outerHTML);
}
