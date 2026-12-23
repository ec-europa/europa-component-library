import {
  merge,
  renderTwigFileAsNode,
  renderTwigFileAsHtml,
} from '@ecl/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';

import data from './demo/data';

expect.extend(toHaveNoViolations);

describe('Blockquote', () => {
  const template = '@ecl/blockquote/blockquote.html.twig';
  const render = (params) => renderTwigFileAsNode(template, params);

  describe('Default', () => {
    test('renders correctly', () => {
      expect.assertions(1);

      return expect(render(data)).resolves.toMatchSnapshot();
    });

    test('renders correctly with extra class names', () => {
      expect.assertions(1);

      const optionsWithExtraClasses = merge(data, {
        extra_classes: 'custom-class custom-class--test',
      });

      return expect(render(optionsWithExtraClasses)).resolves.toMatchSnapshot();
    });

    test('renders correctly with extra attributes', () => {
      expect.assertions(1);

      const optionsWithExtraClasses = merge(data, {
        extra_attributes: [
          { name: 'data-test', value: 'data-test-value' },
          { name: 'data-test-1', value: 'data-test-value-1' },
        ],
      });

      return expect(render(optionsWithExtraClasses)).resolves.toMatchSnapshot();
    });

    test('renders correctly without sources', () => {
      expect.assertions(1);

      const withoutSources = { ...data, sources: [] };

      return expect(render(withoutSources)).resolves.toMatchSnapshot();
    });

    test('passes the accessibility tests', async () => {
      expect(
        await axe(await renderTwigFileAsHtml(template, data, true)),
      ).toHaveNoViolations();
    });
  });

  describe('Attribution', () => {
    test('is not rendered without author and sources', async () => {
      expect.assertions(1);

      const container = await render({ citation: 'Quote' });

      expect(
        container.querySelector('.ecl-blockquote__attribution'),
      ).toBeNull();
    });

    test('renders the sources without an empty author', async () => {
      expect.assertions(2);

      const container = await render({
        citation: 'Quote',
        sources: [{ name: 'Source' }],
      });

      expect(container.querySelector('.ecl-blockquote__author')).toBeNull();
      expect(
        container.querySelector('.ecl-blockquote__sources'),
      ).not.toBeNull();
    });
  });
});
