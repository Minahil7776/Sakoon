import AuthScreen from "@/components/auth/AuthScreen";

export const metadata = { title: "Reset password — Sakoon", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token : "";
  return <AuthScreen initialMode={token ? "reset" : "resetInvalid"} resetToken={token} />;
}
