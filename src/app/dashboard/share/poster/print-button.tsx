"use client";
import { Printer } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={buttonClass("primary", "lg", true)}>
      <Printer className="size-5" /> Print or save as PDF
    </button>
  );
}
