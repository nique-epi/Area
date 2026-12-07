import { tva } from '@gluestack-ui/utils/nativewind-utils';
import type React from 'react';
import { Text } from 'react-native';

const sectionLabelStyle = tva({
  base: 'text-xs font-semibold uppercase tracking-[0.5px] text-muted-foreground',
});

type SectionLabelProps = React.ComponentProps<typeof Text>;

export function SectionLabel({ className, ...props }: SectionLabelProps) {
  return (
    <Text className={sectionLabelStyle({ class: className })} {...props} />
  );
}
