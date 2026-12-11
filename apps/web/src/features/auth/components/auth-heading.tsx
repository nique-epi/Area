export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div>
      <h1 className="text-balance font-bold font-display font-stretch-semi-expanded text-3xl leading-tight tracking-tight">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-1 text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}
