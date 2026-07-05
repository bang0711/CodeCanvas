import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

export function NumberInput({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  // local buffer so intermediate/empty text while typing isn't rejected
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  const commit = () => {
    const v = Number(text);
    if (Number.isFinite(v)) {
      const clamped = Math.min(max, Math.max(min, Math.round(v)));
      onChange(clamped);
      setText(String(clamped));
    } else {
      setText(String(value));
    }
  };

  return (
    <Input
      type="number"
      value={text}
      min={min}
      max={max}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      className="h-7 w-20 rounded-[12px]! text-center text-xs"
    />
  );
}
