import * as React from "react";
import { Send } from "lucide-react";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <Send className="size-4" />
          </div>
          <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
            Olynex
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
