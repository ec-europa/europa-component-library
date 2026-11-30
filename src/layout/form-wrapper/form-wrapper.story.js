import { withNotes } from '@ecl/storybook-addon-notes';
import withCode from '@ecl/storybook-addon-code';

import dataDemo from './demo/data';
import formWrapper from './form-wrapper.html.twig';
import notes from './README.md?raw';

const getArgs = (data) => ({
  title_level: data.title.level,
  title_label: data.title.label,
  description_label: data.description,
  row_1: 3,
  row_2: 2,
  divider: data.divider,
  sidebar: false,
});

const getArgTypes = () => ({
  title_level: {
    name: 'heading level',
    type: 'select',
    description: 'Heading level in the hierarchy',
    options: [2, 3, 4],
    control: {
      labels: {
        2: 'heading 2',
        3: 'heading 3',
        4: 'heading 4',
      },
    },
    mapping: {
      'heading 2': 2,
      'heading 3': 3,
      'heading 4': 4,
    },
    table: {
      type: 'int',
      defaultValue: { summary: '2' },
      category: 'Content',
    },
  },
  title_label: {
    name: 'title',
    type: { name: 'string' },
    table: { category: 'Content' },
  },
  description_label: {
    name: 'description',
    type: { name: 'string' },
    table: { category: 'Content' },
  },
  row_1: {
    name: 'items in row 1',
    control: { type: 'range', min: 0, max: 3, step: 1 },
    table: { category: 'Content' },
  },
  row_2: {
    name: 'items in row 2',
    control: { type: 'range', min: 0, max: 3, step: 1 },
    table: { category: 'Content' },
  },
  divider: {
    name: 'divider',
    type: { name: 'boolean' },
    description: 'Dividers between rows',
    control: { type: 'boolean' },
    table: {
      type: 'bool',
      category: 'Display',
      defaultValue: { summary: 'false' },
    },
  },
  sidebar: {
    name: 'demo sidebar display',
    type: { name: 'boolean' },
    description:
      'Display the form wrapper in a sidebar (3 grid columns), to test container-query responsiveness',
    control: { type: 'boolean' },
    table: { category: 'Test content' },
  },
});

const prepareData = (data, args) => {
  const clone = JSON.parse(JSON.stringify(data));
  const pool = data.rows.flatMap((row) => row.items);
  let index = 0;

  clone.rows = [args.row_1, args.row_2].map((count) => ({
    items: Array.from({ length: count }, () => {
      const item = pool[index % pool.length];
      index += 1;
      return item;
    }),
  }));

  clone.title.label = args.title_label;
  clone.title.level = args.title_level;
  clone.description = args.description_label;

  return Object.assign(clone, args);
};

export default {
  title: 'Layout/Form Wrapper',
  decorators: [withNotes, withCode],
};

export const Default = (_, { loaded: { component } }) => component;

const renderStory = async (data, args) => {
  const renderedForm = await formWrapper(prepareData(data, args));

  if (args.sidebar) {
    return `<div class="ecl-container">
      <div class="ecl-row ecl-u-mt-l">
        <aside class="ecl-col-l-3 ecl-u-mb-l ecl-u-mb-l-none">${renderedForm}</aside>
        <div class="ecl-col-l-9">
          <div class="ecl-u-bg-dark-20 ecl-u-bg-grey-75 ecl-u-pa-m ecl-u-height-100 ecl-u-box-sizing-border">Main content</div>
        </div>
      </div>
    </div>`;
  }

  return `<div class="ecl-container">${renderedForm}</div>`;
};

Default.render = async (args) => renderStory(dataDemo, args);
Default.storyName = 'default';
Default.args = getArgs(dataDemo);
Default.argTypes = getArgTypes();
Default.parameters = {
  notes: {
    markdown: notes,
    json: ({ args }) => prepareData(dataDemo, args),
  },
};
