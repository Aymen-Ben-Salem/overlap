import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Create your Overlap account</h1>
      <p className="mt-2 text-[15px] text-muted-foreground">
        A private workspace for your courses, submissions and results.
      </p>
      <RegisterForm />
      <p className="mt-6 text-[14px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Log in
        </Link>
      </p>
    </>
  );
}
