"use client";
import { useId } from "react";
export const FileField = ({ name = "file", label = "File", accept, hint, className, multiple }: { name?: string; label?: string; accept: string; hint?: string; className?: string; multiple?: boolean }) => {
  const id = useId();
  return <div className={className}><label htmlFor={id} className="text-[15px] font-semibold text-ink">{label}</label>{hint && <p id={`${id}h`} className="text-[14px] text-ink-soft">{hint}</p>}<input id={id} aria-describedby={hint ? `${id}h` : undefined} type="file" name={name} accept={accept} multiple={multiple} className="mt-1.5 block w-full rounded-md border border-line-strong bg-surface p-2 text-[15px] file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-surface-2 file:px-3 file:py-1.5 file:font-semibold file:text-ink" /></div>;
};
