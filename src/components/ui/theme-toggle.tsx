"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";

import { THEME_COLORS } from "@/lib/theme";
import { setTheme, useTheme } from "@/lib/use-theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  // Match the mobile browser toolbar to the active palette.
  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", THEME_COLORS[theme]);
  }, [theme]);

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      className={cn(
        "inline-grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-border-strong hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:size-9",
        className,
      )}
    >
      {theme === "dark" ? (
        <Sun aria-hidden className="size-[18px]" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden className="size-[18px]" strokeWidth={1.75} />
      )}
    </button>
  );
}
