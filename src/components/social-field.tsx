export function SocialField({
  icon,
  prefix,
  name,
  defaultValue,
  placeholder,
}: {
  icon: string;
  prefix: string;
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <label className="touch-target flex items-center overflow-hidden rounded-xl border border-line bg-ink">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center text-base" aria-hidden="true">
        {icon}
      </span>
      {prefix && (
        <span className="shrink-0 text-sm text-muted">{prefix}</span>
      )}
      <input
        name={name}
        type="text"
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-fg placeholder:text-muted/50 focus:outline-none"
      />
    </label>
  );
}
