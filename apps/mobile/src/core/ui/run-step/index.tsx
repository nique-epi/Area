import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type React from 'react';
import { Text, View } from 'react-native';

import { type RunStatus, RunStatusIcon } from '@/core/ui/run-status';
import { SectionLabel } from '@/core/ui/section-label';

const stepBodyStyle = tva({
  base: 'flex-1 gap-1',
  variants: {
    isLast: {
      true: '',
      false: 'pb-5',
    },
  },
});

type RunStepProps = {
  status: RunStatus;
  label: string;
  title: string;
  detail?: string;
  // Hides the line that links this step to the next one.
  isLast?: boolean;
  children?: React.ReactNode;
};

export function RunStep({
  status,
  label,
  title,
  detail,
  isLast = false,
  children,
}: RunStepProps) {
  return (
    <View className="flex-row gap-3.5">
      <View className="items-center">
        <RunStatusIcon status={status} size="sm" />
        {isLast ? null : <View className="my-1 w-px flex-1 bg-border" />}
      </View>
      <View className={stepBodyStyle({ isLast })}>
        <SectionLabel>{label}</SectionLabel>
        <Text className="text-[15px] font-semibold text-foreground">
          {title}
        </Text>
        {detail ? (
          <Text className="text-sm leading-5 text-muted-foreground">
            {detail}
          </Text>
        ) : null}
        {children}
      </View>
    </View>
  );
}
