import { tva } from '@gluestack-ui/utils/nativewind-utils';
import { Text, View } from 'react-native';

import { decorative } from '@/core/ui/decorative';

const tileStyle = tva({
  base: 'items-center justify-center rounded-[10px] border border-border bg-muted',
  variants: {
    size: {
      sm: 'h-9 w-9',
      md: 'h-10 w-10',
    },
  },
});

type ServiceTileProps = {
  initials: string;
  size?: 'sm' | 'md';
};

// The service name is always written next to the tile.
export function ServiceTile({ initials, size = 'md' }: ServiceTileProps) {
  return (
    <View className={tileStyle({ size })} {...decorative}>
      <Text className="text-sm font-bold text-foreground">{initials}</Text>
    </View>
  );
}
