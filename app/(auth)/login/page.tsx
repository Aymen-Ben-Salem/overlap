import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Log in to Overlap</h1>
      <p className="mt-2 text-[15px] text-muted-foreground">Your courses and results are where you left them.</p>
      <LoginForm />
      <p className="mt-6 text-[14px] text-muted-foreground">
        New here?{" "}
        <Link href="/register" className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Create an account
        </Link>
      </p>
    </>
  );
}
