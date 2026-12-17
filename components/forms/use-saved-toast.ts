"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Shows a toast each time a form saves successfully (its action returned a new `savedAt`). */
export function useSavedToast(savedAt: number | undefined, message: string, onSaved?: () => void) {
  useEffect(() => {
    if (!savedAt) return;
    toast.success(message);
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAt]);
}
