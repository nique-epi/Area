import type React from 'react';
import { Text, View } from 'react-native';

import { ChevronRightIcon, Icon } from '@/core/ui/icon';
import { Pressable } from '@/core/ui/pressable';

const ROW_CLASS_NAME = 'min-h-14 flex-row items-center gap-3 px-4';

type ListRowProps = {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  // Defaults to a chevron when the row is pressable.
  trailing?: React.ReactNode;
  onPress?: () => void;
};

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
}: ListRowProps) {
  const content = (
    <>
      {leading}
      <View className="flex-1 gap-0.5">
        <Text className="text-[15px] text-foreground">{title}</Text>
        {subtitle ? (
          <Text className="text-[13px] text-muted-foreground" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ??
        (onPress ? (
          <Icon as={ChevronRightIcon} size="md" className="text-ring" />
        ) : null)}
    </>
  );
  if (!onPress) {
    return <View className={ROW_CLASS_NAME}>{content}</View>;
  }
  return (
    <Pressable
      className={ROW_CLASS_NAME}
      onPress={onPress}
      accessibilityRole="button"
    >
      {content}
    </Pressable>
  );
}
