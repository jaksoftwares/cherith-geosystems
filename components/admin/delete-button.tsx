"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { useToast } from "@/components/admin/toast";

export type ActionResult = { success?: boolean; error?: string } | void;

interface DeleteButtonProps {
  /** Server action, already bound to the record id. */
  action: () => Promise<ActionResult>;
  /** Human name of the record, used in the confirm prompt and toast. */
  itemName: string;
  className?: string;
}

export function DeleteButton({ action, itemName, className }: DeleteButtonProps) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const handleClick = () => {
    if (!window.confirm(`Delete "${itemName}"? This cannot be undone.`)) return;

    startTransition(async () => {
      try {
        const result = await action();
        if (result && result.error) {
          toast("error", `Couldn't delete "${itemName}": ${result.error}`);
          return;
        }
        toast("success", `Deleted "${itemName}".`);
        router.refresh();
      } catch (err) {
        console.error(err);
        toast("error", `Couldn't delete "${itemName}". Please try again.`);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-label={`Delete ${itemName}`}
      title="Delete"
      className={
        className ??
        "p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors disabled:opacity-50"
      }
    >
      {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
    </button>
  );
}
