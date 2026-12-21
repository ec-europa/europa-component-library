import { queryOne, queryAll } from '@ecl/dom-utils';

/**
 * @param {Object} options
 * @param {String} options.slider Slider instance (embla)
 * @param {String} options.accessibility Accessibility plugin instance (embla)
 * @param {HTMLElement} options.pagerElement Slider pager root
 * @param {Boolean} options.dots Enable pagination dots
 * @param {String} options.prevSelector Css class of the prev button
 * @param {String} options.nextSelector Css class of the next button
 * @param {String} options.dotsSelector Css class of the dots wrapper
 * @param {String} options.dotSelector Css class of the single dot
 * @param {String} options.activeDotSelector Css class to be assigned to the active dot
 * @param {String} options.dotTemplateSelector Dots template selector
 * @param {HTMLElement} options.counterElement Slide counter ("x of y")
 * @param {String} options.counterLabel Label used between current and total count (default: 'of')
 */

export class SliderPager {
  constructor({
    slider,
    accessibility,
    pagerElement,
    prevSelector = '.ecl-slider-pager__prev',
    nextSelector = '.ecl-slider-pager__next',
    dots = true,
    dotsSelector = '.ecl-slider-pager__dots',
    dotTemplateSelector = '[data-ecl-slider-dot-template]',
    dotSelector = '.ecl-slider-pager__dot',
    activeDotSelector = 'ecl-slider-pager__dot--active',
    counterElement,
    counterLabel,
  } = {}) {
    this.slider = slider;
    this.accessibility = accessibility;
    this.prevSelector = prevSelector;
    this.nextSelector = nextSelector;
    this.pagerElement = pagerElement;
    this.dots = dots;
    this.dotsSelector = dotsSelector;
    this.dotTemplateSelector = dotTemplateSelector;
    this.dotSelector = dotSelector;
    this.activeDotSelector = activeDotSelector;
    this.counterElement = counterElement;
    this.counterLabel = counterLabel || 'of';

    this.dotNodes = [];
    this.resizeTimer = null;

    this.toggleButtonsDisabled = this.toggleButtonsDisabled.bind(this);
    this.setupButtonsAccessibility = this.setupButtonsAccessibility.bind(this);
    this.updateDots = this.updateDots.bind(this);
    this.rebuildDots = this.rebuildDots.bind(this);
    this.updateCounter = this.updateCounter.bind(this);
    this.handleResize = this.handleResize.bind(this);
    this.handleKeyboard = this.handleKeyboard.bind(this);
    this.escapeSlider = this.escapeSlider.bind(this);
    this.onPrevClick = this.onPrevClick.bind(this);
    this.onNextClick = this.onNextClick.bind(this);
  }

  /**
   * Initialise component.
   *
   * @memberof SliderPager
   */
  init() {
    if (!this.slider || !this.pagerElement) {
      return;
    }

    this.prevButton = queryOne(this.prevSelector, this.pagerElement);
    this.nextButton = queryOne(this.nextSelector, this.pagerElement);
    this.dotsContainer = this.dots
      ? queryOne(this.dotsSelector, this.pagerElement)
      : null;
    this.dotTemplate = this.dots
      ? queryOne(this.dotTemplateSelector, this.pagerElement)
      : null;

    if (this.prevButton && this.nextButton) {
      this.toggleButtonsDisabled(this.slider);

      this.slider.on('select', this.toggleButtonsDisabled);
      this.slider.on('reinit', this.toggleButtonsDisabled);

      this.prevButton.addEventListener('click', this.onPrevClick);
      this.nextButton.addEventListener('click', this.onNextClick);

      this.setupButtonsAccessibility();
      this.slider.on('reinit', this.setupButtonsAccessibility);
    }

    if (this.dotsContainer && this.dotTemplate) {
      this.rebuildDots();
      this.slider.on('reinit', this.rebuildDots);
      this.updateDots();
      this.slider.on('select', this.updateDots);
      this.accessibility?.setupDotButtons(this.dotsContainer);
    }

    if (this.counterElement) {
      this.updateCounter();
      this.slider.on('select', this.updateCounter);
      this.slider.on('reinit', this.updateCounter);
    }

    this.slider.rootNode().addEventListener('keydown', this.handleKeyboard);
    window.addEventListener('resize', this.handleResize);
  }

  /**
   * Destroy component.
   *
   * @memberof SliderPager
   */
  destroy() {
    if (!this.slider) return;

    clearTimeout(this.resizeTimer);
    this.slider.rootNode().removeEventListener('keydown', this.handleKeyboard);
    this.slider.off('select', this.toggleButtonsDisabled);
    this.slider.off('reinit', this.toggleButtonsDisabled);
    this.slider.off('reinit', this.setupButtonsAccessibility);

    this.slider.off('select', this.updateDots);
    this.slider.off('reinit', this.rebuildDots);

    this.slider.off('select', this.updateCounter);
    this.slider.off('reinit', this.updateCounter);

    if (this.prevButton && this.nextButton) {
      this.prevButton.removeEventListener('click', this.onPrevClick);
      this.nextButton.removeEventListener('click', this.onNextClick);
    }

    window.removeEventListener('resize', this.handleResize);
  }

  /**
   * Prev button click handler
   *
   * @memberof SliderPager
   */
  onPrevClick() {
    this.slider.goToPrev();
  }

  /**
   * Next button click handler.
   *
   * @memberof SliderPager
   */
  onNextClick() {
    this.slider.goToNext();
  }

  /**
   * Set the aria attributes of the prev and next buttons.
   * The aria-label is only a fallback, for buttons without a label.
   *
   * @memberof SliderPager
   */
  setupButtonsAccessibility() {
    if (!this.accessibility) return;

    this.accessibility.setupPrevAndNextButtons(
      this.prevButton,
      this.nextButton,
    );

    [this.prevButton, this.nextButton].forEach((button) => {
      if (button.textContent.trim()) {
        button.removeAttribute('aria-label');
      }
    });
  }

  /**
   * Toggle disable status of the prev and next buttons.
   *
   * @memberof SliderPager
   */
  toggleButtonsDisabled(emblaApi) {
    if (this.prevButton) {
      this.prevButton.toggleAttribute('disabled', !emblaApi.canGoToPrev());
    }

    if (this.nextButton) {
      this.nextButton.toggleAttribute('disabled', !emblaApi.canGoToNext());
    }

    if (this.pagerElement && this.prevButton && this.nextButton) {
      if (!emblaApi.canGoToNext() && !emblaApi.canGoToPrev()) {
        this.pagerElement.style.display = 'none';
      } else {
        this.pagerElement.style.removeProperty('display');
      }
    }
  }

  /**
   * Generate dots.
   *
   * @memberof SliderPager
   */
  rebuildDots() {
    if (!this.dotsContainer || !this.dotTemplate) return;

    const canScroll = this.slider.canGoToPrev() || this.slider.canGoToNext();

    if (this.pagerElement) {
      this.pagerElement.style.display = canScroll ? '' : 'none';
    }

    if (!canScroll) {
      this.dotsContainer.innerHTML = '';
      this.dotNodes = [];
      return;
    }

    this.dotsContainer.innerHTML = this.slider
      .snapList()
      .map(() => this.dotTemplate.innerHTML)
      .join('');

    this.dotNodes = Array.from(queryAll(this.dotSelector, this.dotsContainer));

    this.dotNodes.forEach((dot, index) => {
      dot.addEventListener('click', () => this.slider.goTo(index));
    });

    this.accessibility?.setupDotButtons(this.dotsContainer);

    this.updateDots();
  }

  /**
   * Update dots status.
   *
   * @memberof SliderPager
   */
  updateDots() {
    const index = this.slider.selectedSnap();

    this.dotNodes.forEach((dot, i) => {
      dot.classList.toggle(this.activeDotSelector, i === index);
    });
  }

  /**
   * Update the counter, and hide it when there is nothing to scroll.
   *
   * @memberof SliderPager
   */
  updateCounter() {
    const current = this.slider.selectedSnap() + 1;
    const total = this.slider.snapList().length;
    const canScroll = this.slider.canGoToPrev() || this.slider.canGoToNext();

    this.counterElement.textContent = `${current} ${this.counterLabel} ${total}`;
    this.counterElement.style.display = canScroll ? '' : 'none';
  }

  /**
   * Trigger events on resize
   * Uses a debounce, for performance
   *
   * @memberof SliderPager
   */
  handleResize() {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => {
      if (this.slider) {
        if (this.dotsContainer && this.dotTemplate) {
          this.rebuildDots();
          this.updateDots();
        }
        if (this.toggleButtonsDisabled) {
          this.toggleButtonsDisabled(this.slider);
        }
      }
    }, 100);
  }

  /**
   * Handle keyboard events for accessibility.
   *
   * @memberof SliderPager
   */
  handleKeyboard(e) {
    if (e.key === 'Escape') {
      this.escapeSlider();
    }
  }

  /**
   * Moves the focus out of the slider when Escape is pressed.
   *
   * @memberof SliderPager
   */
  escapeSlider() {
    if (this.slider.canGoToNext()) {
      this.nextButton.focus();
      return;
    }

    // Move focus on the disabled next button in case there are no dots.
    if (
      this.dotNodes.length === 0 &&
      !this.slider.canGoToNext() &&
      this.nextButton
    ) {
      this.nextButton.disabled = false;
      this.nextButton.style.display = 'flex';
      this.nextButton.style.visibility = 'visible';
      this.nextButton.classList.add('.ecl-slider-pager__next--escape');
      this.nextButton.focus();
      return;
    }

    if (this.dotNodes.length > 0) {
      const lastDot = this.dotNodes[this.dotNodes.length - 1];
      lastDot.focus();
    }
  }
}

export default SliderPager;
