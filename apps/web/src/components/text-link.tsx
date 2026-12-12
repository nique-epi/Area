import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';

export function TextLink(props: ComponentProps<typeof Link>) {
  return (
    <Link
      className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
      {...props}
    />
  );
}
