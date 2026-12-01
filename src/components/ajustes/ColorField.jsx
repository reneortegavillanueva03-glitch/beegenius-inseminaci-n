import Field from "@/components/common/Field";
import { Input } from "@/components/ui/input";

export default function ColorField({ label, value, onChange }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label={label}
          className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1"
        />
        <Input value={value} onChange={(event) => onChange(event.target.value)} className="font-mono uppercase" />
      </div>
    </Field>
  );
}