/* global MutationObserver, ResizeObserver */

import React, { useEffect, useMemo, useState } from 'react';
import { Button } from 'storybook/internal/components';
import { useParameter } from 'storybook/manager-api';

const getColorForBreakpoint = (label) => {
  switch (label) {
    case 'xs':
      return '#ef4444';
    case 's':
      return '#f97316';
    case 'm':
      return '#eab308';
    case 'l':
      return '#22c55e';
    case 'xl':
      return '#3b82f6';
    default:
      return '#6b7280';
  }
};

// Size queries use the content box of the selected container.
const getContentWidth = (element) => {
  const styles = element.ownerDocument.defaultView.getComputedStyle(element);
  const padding =
    Number.parseFloat(styles.paddingLeft) +
    Number.parseFloat(styles.paddingRight);
  const borders =
    Number.parseFloat(styles.borderLeftWidth) +
    Number.parseFloat(styles.borderRightWidth);
  const width = Number.parseFloat(styles.width);

  if (Number.isNaN(width)) {
    return Math.max(0, element.clientWidth - padding);
  }

  return Math.max(
    0,
    width - (styles.boxSizing === 'border-box' ? padding + borders : 0),
  );
};

export const WidthIndicator = () => {
  const breakpoints = useParameter('breakpoints', {});
  const { container } = useParameter('breakpointIndicator', {});
  const [measurement, setMeasurement] = useState({
    width: 0,
    isContainer: false,
  });

  const sortedBps = useMemo(
    () =>
      Object.entries(breakpoints)
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => a.value - b.value),
    [breakpoints],
  );

  useEffect(() => {
    const preview = document.querySelector('#storybook-preview-iframe');
    if (!preview) return undefined;

    let target = null;
    let mutations;

    const updateWidth = () => {
      const width = Math.floor(
        target ? getContentWidth(target) : preview.clientWidth,
      );
      const isContainer = Boolean(target);
      setMeasurement((previous) =>
        previous.width === width && previous.isContainer === isContainer
          ? previous
          : { width, isContainer },
      );
    };

    const resizeObserver = new ResizeObserver(updateWidth);
    resizeObserver.observe(preview);

    const syncTarget = () => {
      const next = container
        ? preview.contentDocument?.querySelector(container) || null
        : null;
      if (next !== target) {
        if (target) resizeObserver.unobserve(target);
        target = next;
        if (target) resizeObserver.observe(target);
      }
      updateWidth();
    };

    const observeDocument = () => {
      mutations?.disconnect();
      syncTarget();
      const root = preview.contentDocument?.documentElement;
      if (container && root) {
        mutations = new MutationObserver(syncTarget);
        mutations.observe(root, { childList: true, subtree: true });
      }
    };

    observeDocument();
    preview.addEventListener('load', observeDocument);
    window.addEventListener('resize', updateWidth);

    return () => {
      preview.removeEventListener('load', observeDocument);
      window.removeEventListener('resize', updateWidth);
      mutations?.disconnect();
      resizeObserver.disconnect();
    };
  }, [container]);

  const { width, isContainer } = measurement;
  const bp = sortedBps.reduce(
    (current, breakpoint) =>
      width >= breakpoint.value ? breakpoint.label : current,
    '',
  );
  const label = isContainer ? 'Container' : 'Preview';

  return (
    <Button
      ariaLabel={`${label} width: ${width}px${bp ? ` (${bp})` : ''}`}
      title={`${label} width: ${width}px${bp ? ` (${bp})` : ''}`}
      variant="ghost"
      style={{
        backgroundColor: getColorForBreakpoint(bp),
        color: 'white',
        fontWeight: 'bold',
        transition: 'background-color 0.2s ease',
      }}
    >
      🧭 {width}px {bp && `(${bp})`}
      {isContainer && ' · container'}
    </Button>
  );
};
