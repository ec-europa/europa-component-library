import {
  merge,
  renderTwigFileAsNode,
  renderTwigFileAsHtml,
} from '@ecl/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';

import dataSimple from './demo/data--simple';
import dataLong from './demo/data--long';

expect.extend(toHaveNoViolations);

describe('Breadcrumb', () => {
  const template = '@ecl/breadcrumb/breadcrumb.html.twig';
  const render = (params) => renderTwigFileAsNode(template, params);

  describe('Simple', () => {
    const data = merge(dataSimple, {
      ellipsis_label: 'Click to expand',
    });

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

    test('passes the accessibility tests', async () => {
      expect(
        await axe(await renderTwigFileAsHtml(template, data)),
      ).toHaveNoViolations();
    });
  });

  describe('Long', () => {
    const data = merge(dataLong, {
      extra_attributes: [{ name: 'data-ecl-auto-init', value: 'Breadcrumb' }],
      ellipsis_label: 'Click to expand',
    });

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

    test('passes the accessibility tests', async () => {
      expect(
        await axe(await renderTwigFileAsHtml(template, data)),
      ).toHaveNoViolations();
    });
  });

  describe('Min items', () => {
    test('keeps min_items_left items before the ellipsis', async () => {
      expect.assertions(1);

      const container = await render({
        links: [1, 2, 3, 4, 5, 6].map((i) => ({
          label: `Link ${i}`,
          path: '/example',
        })),
        min_items_left: 2,
      });
      const items = [
        ...container.querySelectorAll('.ecl-breadcrumb__segment'),
      ].map((item) =>
        item.hasAttribute('data-ecl-breadcrumb-ellipsis')
          ? 'ellipsis'
          : item.getAttribute('data-ecl-breadcrumb-item'),
      );

      expect(items).toEqual([
        'static',
        'static',
        'ellipsis',
        'expandable',
        'expandable',
        'static',
        'static',
      ]);
    });
  });
});
