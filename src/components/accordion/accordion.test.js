import {
  merge,
  renderTwigFileAsNode,
  renderTwigFileAsHtml,
} from '@ecl/test-utils';
import { axe, toHaveNoViolations } from 'jest-axe';

import demoData from './demo/data';
import demoSidebar from './demo/data--sidebar';

expect.extend(toHaveNoViolations);

describe('Accordion', () => {
  const template = '@ecl/accordion/accordion.html.twig';
  const render = (params) => renderTwigFileAsNode(template, params);

  test('renders correctly', () => {
    expect.assertions(1);

    return expect(render(demoData)).resolves.toMatchSnapshot();
  });

  test('renders correctly in the sidebar', () => {
    expect.assertions(1);

    return expect(render(demoSidebar)).resolves.toMatchSnapshot();
  });

  test('renders correctly in the sidebar with a custom media query', () => {
    expect.assertions(1);

    return expect(
      render({ ...demoSidebar, sidebar_media_query: '(min-width: 768px)' }),
    ).resolves.toMatchSnapshot();
  });

  test('renders correctly with a single custom icon', () => {
    expect.assertions(1);

    const optionsWithSingleIcon = merge(demoData, {
      icon: { name: 'corner-arrow', family: 'phosphor' },
    });

    return expect(render(optionsWithSingleIcon)).resolves.toMatchSnapshot();
  });

  test('renders correctly with a custom icon pair', () => {
    expect.assertions(1);

    const optionsWithCustomIcons = merge(demoData, {
      icon: [
        { name: 'corner-arrow', family: 'phosphor' },
        { name: 'close', family: 'phosphor' },
      ],
    });

    return expect(render(optionsWithCustomIcons)).resolves.toMatchSnapshot();
  });

  test('renders correctly with extra toggle class names', () => {
    expect.assertions(1);

    const optionsWithExtraToggleClasses = JSON.parse(JSON.stringify(demoData));
    optionsWithExtraToggleClasses.items[0].toggle.extra_classes =
      'custom-class custom-class--test';

    return expect(
      render(optionsWithExtraToggleClasses),
    ).resolves.toMatchSnapshot();
  });

  test('renders correctly with extra class names', () => {
    expect.assertions(1);

    const optionsWithExtraClasses = merge(demoData, {
      extra_classes: 'custom-class custom-class--test',
    });

    return expect(render(optionsWithExtraClasses)).resolves.toMatchSnapshot();
  });

  test('renders correctly with extra attributes', () => {
    expect.assertions(1);

    const optionsWithExtraAttrs = merge(demoData, {
      extra_attributes: [
        { name: 'data-test', value: 'data-test-value' },
        { name: 'data-test-1', value: 'data-test-value-1' },
      ],
    });

    return expect(render(optionsWithExtraAttrs)).resolves.toMatchSnapshot();
  });

  test('keeps extra attributes with a custom sidebar media query', async () => {
    const accordion = await render({
      ...demoSidebar,
      sidebar_media_query: '(min-width: 768px)',
      extra_attributes: [{ name: 'data-test', value: 'data-test-value' }],
    });

    const element = accordion.querySelector('.ecl-accordion');

    expect(element.getAttribute('data-test')).toBe('data-test-value');
    expect(element.getAttribute('data-ecl-accordion-sidebar-media-query')).toBe(
      '(min-width: 768px)',
    );
  });

  test('marks a single item as first and last', async () => {
    const accordion = await render({ items: [demoData.items[0]] });
    const item = accordion.querySelector('.ecl-accordion__item');

    expect(item.classList.contains('is-first')).toBe(true);
    expect(item.classList.contains('is-last')).toBe(true);
  });

  test('separates icon extra classes', async () => {
    const accordion = await render(
      merge(demoData, {
        icon: [
          { name: 'plus', family: 'phosphor', extra_classes: 'custom-icon' },
          { name: 'minus', family: 'phosphor' },
        ],
      }),
    );
    const icon = accordion.querySelector('.ecl-accordion__toggle-icon');

    expect(icon.classList.contains('custom-icon')).toBe(true);
  });

  test('passes the accessibility tests', async () => {
    expect(
      await axe(await renderTwigFileAsHtml(template, demoData, true)),
    ).toHaveNoViolations();
  });
});
