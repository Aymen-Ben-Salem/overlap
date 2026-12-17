"use client";

import { useEffect } from "react";
import { toast } from "sonner";

/** Shows a toast each time a settings form saves successfully. */
export function useSavedToast(savedAt: number | undefined, message: string, onSaved?: () => void) {
  useEffect(() => {
    if (!savedAt) return;
    toast.success(message);
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedAt]);
}
