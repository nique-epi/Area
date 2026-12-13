import { useTranslations } from 'next-intl';
import type { SelectOption } from '@/components/select-field';
import { BOOLEAN_TEXTS } from '@/features/editor/lib/draft';

export function choiceValue(owner: string, item: string): string {
  return JSON.stringify([owner, item]);
}

export function useBooleanChoices(): SelectOption[] {
  const t = useTranslations('Editor');

  return BOOLEAN_TEXTS.map((value) => ({
    value,
    label: t(`booleans.${value}`),
  }));
}
