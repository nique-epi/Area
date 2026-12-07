import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { View } from 'react-native';

import { decorative } from '@/core/ui/decorative';
import { CheckIcon, CloseIcon, Icon } from '@/core/ui/icon';

export type RunStatus = 'success' | 'failure';

const statusIcon = {
  success: { icon: CheckIcon, className: 'text-success' },
  failure: { icon: CloseIcon, className: 'text-destructive-strong' },
} as const;

// The run detail outlines its steps (sm), the history list does not (md).
const statusIconStyle = tva({
  base: 'items-center justify-center rounded-full',
  variants: {
    size: {
      md: 'h-8 w-8',
      sm: 'h-7 w-7 border',
    },
    status: {
      success: 'border-success-border bg-success-subtle',
      failure: 'border-destructive-border bg-destructive-subtle',
    },
  },
});

type RunStatusIconProps = {
  status: RunStatus;
  size?: 'sm' | 'md';
};

// The status is always written next to the icon.
export function RunStatusIcon({ status, size = 'md' }: RunStatusIconProps) {
  return (
    <View className={statusIconStyle({ status, size })} {...decorative}>
      <Icon
        as={statusIcon[status].icon}
        size="xs"
        className={statusIcon[status].className}
      />
    </View>
  );
}

const statusDotStyle = tva({
  base: 'h-1.5 w-1.5 rounded-full',
  variants: {
    status: {
      success: 'bg-success',
      failure: 'bg-destructive',
      never: 'bg-neutral-300',
    },
  },
});

type RunStatusDotProps = {
  status: RunStatus | 'never';
};

export function RunStatusDot({ status }: RunStatusDotProps) {
  return <View className={statusDotStyle({ status })} {...decorative} />;
}
