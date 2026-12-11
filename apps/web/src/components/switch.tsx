type SwitchProps = {
  labelledBy: string;
  isOn: boolean;
  isPending?: boolean;
  onToggle: () => void;
};

export function Switch({
  labelledBy,
  isOn,
  isPending = false,
  onToggle,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-labelledby={labelledBy}
      aria-busy={isPending || undefined}
      aria-disabled={isPending || undefined}
      onClick={isPending ? undefined : onToggle}
      className="group inline-flex h-7 w-12 shrink-0 items-center rounded-full bg-input p-1 transition-colors duration-150 ease-brand focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 aria-checked:bg-primary aria-disabled:opacity-60"
    >
      <span className="size-5 rounded-full bg-background transition-transform duration-150 ease-brand group-aria-checked:translate-x-5 motion-reduce:transition-none" />
    </button>
  );
}
