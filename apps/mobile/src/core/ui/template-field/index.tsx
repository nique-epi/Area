import { Text, View } from 'react-native';

import { Badge, BadgeText } from '@/core/ui/badge';
import { Pressable } from '@/core/ui/pressable';

export type TemplateSegment =
  | { kind: 'text'; value: string }
  | { kind: 'variable'; label: string };

type TemplateFieldProps = {
  label: string;
  segments: TemplateSegment[];
  helper?: string;
  onPress?: () => void;
};

// A field whose value mixes typed text with data coming from the action
// (the subject of a mail built from the title of an issue, for instance).
export function TemplateField({
  label,
  segments,
  helper,
  onPress,
}: TemplateFieldProps) {
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      <Pressable
        className="min-h-11 flex-row flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2"
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        {segments.map((segment, index) =>
          segment.kind === 'text' ? (
            <Text
              // Segments have no identity of their own: the position is the key.
              // biome-ignore lint/suspicious/noArrayIndexKey: see above
              key={index}
              className="text-base text-foreground"
            >
              {segment.value}
            </Text>
          ) : (
            // biome-ignore lint/suspicious/noArrayIndexKey: see above
            <Badge key={index} variant="outline" className="h-[26px]">
              <BadgeText className="text-[13px]">{segment.label}</BadgeText>
            </Badge>
          ),
        )}
      </Pressable>
      {helper ? (
        <Text className="text-[13px] leading-[18px] text-muted-foreground">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}
