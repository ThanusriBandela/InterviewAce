import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { roleSuggestions } from "@/lib/study";

export function RoleInput({ value, onChange }: { value: string; onChange: (role: string) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const suggestions = roleSuggestions(value);
  const choose = (role: string) => { onChange(role); setOpen(false); setActive(-1); };
  return <div className="relative mt-1" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
    <Input aria-label="Job role" role="combobox" aria-autocomplete="list" aria-expanded={open && suggestions.length > 0} aria-controls="role-suggestions" aria-activedescendant={open && active >= 0 ? `role-option-${active}` : undefined} autoComplete="off" placeholder="Type any job role" value={value} maxLength={100}
      onFocus={() => setOpen(true)} onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
        if (e.key === "ArrowDown" && suggestions.length) { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % suggestions.length); }
        if (e.key === "ArrowUp" && suggestions.length) { e.preventDefault(); setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1)); }
        const chosen = suggestions[active];
        if (e.key === "Enter" && open && chosen) { e.preventDefault(); choose(chosen); }
      }} />
    {open && suggestions.length > 0 && <div id="role-suggestions" role="listbox" aria-label="Suggested job roles" className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg">
      {suggestions.map((role, i) => <Button type="button" variant="ghost" role="option" aria-selected={active === i} id={`role-option-${i}`} key={role} className={`h-auto min-h-9 w-full justify-start whitespace-normal text-left ${active === i ? "bg-secondary" : ""}`} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(role)}>{role}</Button>)}
    </div>}
  </div>;
}