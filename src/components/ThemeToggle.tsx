"use client";

import { useTheme } from "../context/ThemeContext";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className="p-2 rounded-xl bg-white/40 dark:bg-slate-800/40 hover:bg-white/60 dark:hover:bg-slate-800/60 border border-white/20 dark:border-slate-700/20 backdrop-blur-md text-slate-700 dark:text-slate-200 transition-all duration-300 shadow-sm"
    >
      {theme === "light" ? (
        <Moon className="w-5 h-5 transition-transform duration-500 hover:rotate-45" />
      ) : (
        <Sun className="w-5 h-5 transition-transform duration-500 hover:rotate-90 text-amber-400" />
      )}
    </button>
  );
}
