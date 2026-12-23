import { renderTwigFileAsHtml } from '@ecl/test-utils';

import { Indicator } from './indicator';

describe('Indicator', () => {
  const template = '@ecl/indicator/indicator.html.twig';

  const init = async (params) => {
    globalThis.ECL = {};
    const container = document.createElement('div');
    container.innerHTML = await renderTwigFileAsHtml(template, params);
    const element = container.querySelector('.ecl-indicator');
    const indicator = new Indicator(element);
    indicator.init();
    return { element, indicator };
  };

  test('updates the value and keeps the screen reader label', async () => {
    expect.assertions(3);

    const { element, indicator } = await init({
      value: '22',
      sr_label: 'new items',
    });

    expect(indicator.increment()).toBe(true);
    expect(element.querySelector('.ecl-indicator__value').textContent).toBe(
      '23',
    );
    expect(element.querySelector('.ecl-indicator__label').textContent).toBe(
      'new items',
    );
  });

  test('adds and removes the value of a dot indicator', async () => {
    expect.assertions(3);

    const { element, indicator } = await init({ sr_label: 'new items' });

    expect(indicator.increment()).toBe(false);
    indicator.setValue(5);
    expect(element.querySelector('.ecl-indicator__value').textContent).toBe(
      '5',
    );
    indicator.clearValue();
    expect(element.querySelector('.ecl-indicator__value')).toBeNull();
  });
});
