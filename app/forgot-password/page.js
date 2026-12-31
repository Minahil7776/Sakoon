import AuthScreen from "@/components/auth/AuthScreen";

export const metadata = { title: "Forgot password — Sakoon", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <AuthScreen initialMode="forgot" />;
}
