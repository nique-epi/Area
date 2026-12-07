'use client';
import { createSwitch } from '@gluestack-ui/core/switch/creator';
import { withStyleContext } from '@gluestack-ui/utils/nativewind-utils';
import React from 'react';
import { Switch as RNSwitch } from 'react-native';

const UISwitch = createSwitch({
  Root: withStyleContext(RNSwitch),
});

// Uniwind types the native switch without className: its colors go through the
// accent-* props instead (https://docs.uniwind.dev/class-names#the-accent-prefix).
const Switch = React.forwardRef<
  React.ComponentRef<typeof UISwitch>,
  React.ComponentProps<typeof UISwitch>
>(function Switch(props, ref) {
  return (
    <UISwitch
      ref={ref}
      trackColorOnClassName="accent-primary"
      trackColorOffClassName="accent-input"
      thumbColorClassName="accent-background"
      ios_backgroundColorClassName="accent-input"
      {...props}
    />
  );
});

Switch.displayName = 'Switch';

export { Switch };
