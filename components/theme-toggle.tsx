"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {/* Icon is chosen by CSS from the .dark class — identical markup on
          server and client, so no hydration mismatch and no flash. */}
      <Sun className="hidden dark:block" strokeWidth={1.5} />
      <Moon className="block dark:hidden" strokeWidth={1.5} />
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}
