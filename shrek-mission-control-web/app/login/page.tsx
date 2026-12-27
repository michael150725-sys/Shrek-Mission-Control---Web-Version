import { Suspense } from "react";
import LoginForm from "./LoginForm";

export const metadata = { title: "Sign in | AngryMaleVet Mission Control" };

export default function LoginPage() {
  return (
    <main className="login-wrap">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
