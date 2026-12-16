import { withNotes } from '@ecl/storybook-addon-notes';
import withCode from '@ecl/storybook-addon-code';
import { getColorModeControls } from '@ecl/story-utils';
import getSystem from '@ecl/builder/utils/getSystem';

import logoDesktop from '@ecl/resources-eu-logo/dist/standard-version/positive/logo-eu--en.svg';
import logoMobile from '@ecl/resources-eu-logo/dist/condensed-version/positive/logo-eu--en.svg';
import demoData from './demo/data';
import siteHeaderCompact from './site-header-compact.html.twig';
import notes from './README.md?raw';

const getArgs = (data) => {
  const args = {};
  if (getSystem() === 'ec') {
    args.color_mode = 'default';
  }
  args.tagline = data.tagline;

  return args;
};

const getArgTypes = () => ({
  ...getColorModeControls(),
  tagline: {
    name: 'tagline',
    type: { name: 'string' },
    description: 'Tagline displayed next to the logo',
    table: {
      type: { summary: 'string' },
      defaultValue: { summary: '' },
      category: 'Content',
    },
  },
});

const prepareData = (data, args) => {
  const clone = JSON.parse(JSON.stringify(data));
  clone.logo.src_desktop = logoDesktop;
  clone.logo.src_mobile = logoMobile;

  return Object.assign(clone, args);
};

export default {
  title: 'Specific/Site header compact',
  decorators: [withNotes, withCode],
  parameters: {
    layout: 'fullscreen',
  },
};

export const Default = (_, { loaded: { component } }) => component;

Default.render = async (args) => siteHeaderCompact(prepareData(demoData, args));
Default.storyName = 'default';
Default.args = getArgs(demoData);
Default.argTypes = getArgTypes();
Default.parameters = {
  notes: {
    markdown: notes,
    json: ({ args }) => prepareData(demoData, args),
  },
};
