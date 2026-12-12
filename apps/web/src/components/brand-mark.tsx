export function BrandMark({
  className = 'bg-current',
}: {
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-5 rounded-l-sm rounded-r-full ${className}`}
    />
  );
}
