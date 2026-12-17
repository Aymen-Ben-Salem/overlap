"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { setTheme } from "@/lib/account";
import { Theme } from "@/lib/generated/prisma/enums";

export async function setThemeAction(theme: Theme): Promise<void> {
  // A Server Action is a public endpoint: check the value really is a Theme.
  if (!Object.values(Theme).includes(theme)) return;
  const user = await requireUser();
  await setTheme(user.id, theme);
  // The root layout renders the theme class, so refresh it everywhere.
  revalidatePath("/", "layout");
}
