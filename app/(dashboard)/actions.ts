"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { setTheme } from "@/lib/account";

export async function setThemeAction(theme: "light" | "dark"): Promise<void> {
  if (theme !== "light" && theme !== "dark") return;
  const user = await requireUser();
  await setTheme(user.id, theme);
  // The root layout renders the theme class, so refresh it everywhere.
  revalidatePath("/", "layout");
}
