import type { Ref } from 'react';

export function AuthHeading({
  title,
  subtitle,
  ref,
}: {
  title: string;
  subtitle?: string;
  ref?: Ref<HTMLHeadingElement>;
}) {
  return (
    <div>
      <h1
        ref={ref}
        tabIndex={ref ? -1 : undefined}
        className="text-balance font-bold font-display font-stretch-semi-expanded text-3xl leading-tight tracking-tight outline-none"
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-1 text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}
