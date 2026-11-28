import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the admin design tokens from app/globals.css, otherwise it
// mistakes `text-label` etc. for colours and drops them when merged with `text-gray-500`.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["page-title", "section-title", "body", "label", "caption", "overline"],
      radius: ["control", "card"],
      shadow: ["card"],
    },
  },
});

/** Merge class names, letting later Tailwind classes override earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
