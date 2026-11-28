"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp } from "lucide-react";
import { iconButtonClass } from "@/components/admin/ui";
import { useToast } from "@/components/admin/toast";

type MoveResult = { ok: boolean; error?: string };

/** Up/down buttons for a row in an ordered list. `action` is a server action bound to the row id. */
export function ReorderButtons({
  action,
  isFirst,
  isLast,
  label,
}: {
  action: (direction: "up" | "down") => Promise<MoveResult>;
  isFirst: boolean;
  isLast: boolean;
  label: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  const move = (direction: "up" | "down") =>
    startTransition(async () => {
      const result = await action(direction);
      if (!result.ok) toast("error", result.error ?? "Couldn't change the order.");
      router.refresh();
    });

  return (
    <div className="flex gap-0.5">
      <button type="button" className={iconButtonClass()} disabled={isFirst || isPending} onClick={() => move("up")} aria-label={`Move ${label} up`} title="Move up">
        <ArrowUp />
      </button>
      <button type="button" className={iconButtonClass()} disabled={isLast || isPending} onClick={() => move("down")} aria-label={`Move ${label} down`} title="Move down">
        <ArrowDown />
      </button>
    </div>
  );
}
