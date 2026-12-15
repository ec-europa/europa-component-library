import { queryOne, queryAll } from '@ecl/dom-utils';

/**
 * @param {HTMLElement} element DOM element for component instantiation and scope
 * @param {Object} options
 * @param {String} options.moreItemLabelSelector Selector for more button label attribute
 * @param {String} options.listsSelector Selector for list element
 * @param {String} options.popoverSelector Selector for list popover
 * @param {String} options.visibleItemsSelector Selector to retrieve the number of visible items
 * @param {Boolean} options.attachClickListener Whether or not to bind click events
 */
export class DescriptionList {
  /**
   * @static
   * Shorthand for instance creation and initialisation.
   *
   * @param {HTMLElement} root DOM element for component instantiation and scope
   *
   * @return {DescriptionList} An instance of DescriptionList.
   */
  static autoInit(root, { DESCRIPTION_LIST: defaultOptions = {} } = {}) {
    const descriptionList = new DescriptionList(root, defaultOptions);
    descriptionList.init();
    root.ECLDescriptionList = descriptionList;
    return descriptionList;
  }

  constructor(
    element,
    {
      listsSelector = '[data-ecl-description-list-collapsible]',
      visibleItemsSelector = 'data-ecl-description-list-visible-items',
      moreItemLabelSelector = 'data-ecl-description-list-more-label',
      popoverSelector = '[data-ecl-description-list-popover]',
      attachClickListener = true,
    } = {},
  ) {
    // Check element
    if (!element || element.nodeType !== Node.ELEMENT_NODE) {
      throw new TypeError(
        'DOM element should be given to initialize this widget.',
      );
    }

    this.element = element;

    // Options
    this.moreItemLabelSelector = moreItemLabelSelector;
    this.listsSelector = listsSelector;
    this.attachClickListener = attachClickListener;
    this.visibleItemsSelector = visibleItemsSelector;
    this.popoverSelector = popoverSelector;

    // Private variables
    this.moreItemLabel = null;
    this.lists = null;
    this.handleClickOnMore = this.handleClickOnMore.bind(this);
  }

  /**
   * Initialise component.
   */
  init() {
    if (!ECL) {
      throw new TypeError('Called init but ECL is not present');
    }
    ECL.components = ECL.components || new Map();

    this.moreItemLabel = this.element.getAttribute(this.moreItemLabelSelector);
    this.visibleItems = this.element.getAttribute(this.visibleItemsSelector);
    this.lists = queryAll(this.listsSelector, this.element);

    // Add see more button in each list and bind click event on it
    if (this.lists[0] && this.visibleItems > 0 && this.moreItemLabel) {
      this.lists.forEach((list) => {
        const items = queryAll('.ecl-description-list__definition-item', list);
        if (items && items.length > this.visibleItems) {
          let button = '';
          if (!list.hasAttribute('data-ecl-description-list-has-popover')) {
            const listItem = document.createElement('li');
            listItem.classList.add('ecl-description-list__see_more');

            button = document.createElement('button');
            button.classList.add('ecl-link', 'ecl-link--standalone');
            button.type = 'button';
            button.textContent = this.moreItemLabel;
            listItem.appendChild(button);
            list.appendChild(listItem);
          } else {
            button = queryOne('.ecl-description-list__see_more', list);
          }

          this.showHide(
            queryAll('.ecl-description-list__definition-item', list),
          );
          if (this.attachClickListener) {
            button.addEventListener('click', this.handleClickOnMore);
          }
        }
      });

      // Set ecl initialized attribute
      this.element.setAttribute('data-ecl-auto-initialized', 'true');
      ECL.components.set(this.element, this);
    }
  }

  /**
   * showHide elements basing on user preference.
   */
  showHide(elements) {
    if (elements) {
      const items = Array.from(elements);
      const baseClass = 'ecl-description-list__definition-item';
      const hiddenClass = `${baseClass}--hidden`;
      const lastVisibleClass = `${baseClass}--last-visible`;

      for (let i = 0; i < items.length; i += 1) {
        const el = items[i];
        el.setAttribute('tabindex', -1);

        if (i < this.visibleItems) {
          el.classList.remove(hiddenClass);
          el.classList.remove(lastVisibleClass);
        } else if (i >= this.visibleItems) {
          el.classList.add(hiddenClass);
        }

        if (i === this.visibleItems - 1) {
          el.classList.add(lastVisibleClass);
        } else {
          el.classList.remove(lastVisibleClass);
        }
      }
    }
  }

  /**
   * Destroy component.
   */
  destroy() {
    if (this.attachClickListener && this.visibleItems > 0) {
      const moreItems = queryAll('.ecl-description-list__see_more');
      if (moreItems[0]) {
        moreItems.forEach((item) => {
          item.removeEventListener('click', this.handleClickOnMore);
        });
      }
    }
    if (this.element) {
      this.element.removeAttribute('data-ecl-auto-initialized');
      ECL.components.delete(this.element);
    }
  }

  /**
   * Expands the list of items.
   * @param {Event} e
   */
  handleClickOnMore(e) {
    e.preventDefault();

    const listItem = e.target.closest('.ecl-description-list__see_more');
    const list = listItem.parentNode;
    let firstHiddenItem = null;
    if (this.element.contains(list)) {
      // Popover use case
      if (list.hasAttribute('data-ecl-description-list-has-popover')) {
        const contentEl = queryOne('.ecl-popover__content', list);
        if (!list.dataset.popoverPopulated) {
          const terms = [];
          let sibling = list.closest(
            '.ecl-description-list__definition',
          )?.previousElementSibling;

          while (sibling?.tagName === 'DT') {
            terms.unshift(sibling.textContent);
            sibling = sibling.previousElementSibling;
          }

          if (terms.length) {
            const span = document.createElement('span');
            span.classList.add('ecl-description-list__term');
            span.textContent = terms.join(', ');
            contentEl.prepend(span);
          }

          const items = Array.from(list.children)
            .filter((item) =>
              item.classList.contains('ecl-description-list__definition-item'),
            )
            .map((item) => {
              const clone = item.cloneNode(true);

              clone.classList.remove(
                'ecl-description-list__definition-item--hidden',
                'ecl-description-list__definition-item--last-visible',
              );

              return clone;
            });

          const popoverList = document.createElement('ul');
          popoverList.classList.add('ecl-description-list__definition-list');
          popoverList.append(...items);

          contentEl.append(popoverList);

          list.dataset.popoverPopulated = 'true';
        }

        // open popover
        return;
      }

      const parentChildren = Array.from(list.children);
      parentChildren.forEach((item) => {
        if (
          item.classList.contains(
            'ecl-description-list__definition-item--hidden',
          )
        ) {
          item.classList.remove(
            'ecl-description-list__definition-item--hidden',
          );

          if (firstHiddenItem === null) {
            firstHiddenItem = item;
          }
        }
        item.classList.remove(
          'ecl-description-list__definition-item--last-visible',
        );
      });

      // Remove the button
      listItem.remove();

      // Put focus on the first revealed item.
      // If it contains a focusable element, focus that directly.
      // Otherwise, focus the item itself
      if (firstHiddenItem !== null) {
        const focusableChild = queryOne(
          'a[href], button, input, [tabindex]:not([tabindex="-1"])',
          firstHiddenItem,
        );
        (focusableChild || firstHiddenItem).focus();
      }
    }
  }
}

export default DescriptionList;
