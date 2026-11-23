import { z } from "zod";
import { TITLES, SPECIALIZATIONS } from "@/lib/options.mjs";

const account = {
  fullName: z.string().trim().min(2, "Enter your full name.").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]{7,18}$/, "Enter a valid phone number, for example +92 300 1234567."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .regex(/[A-Za-z]/, "Include at least one letter.")
    .regex(/[0-9]/, "Include at least one number."),
  confirmPassword: z.string(),
};

const pick = (values, message) => z.enum(values, { errorMap: () => ({ message }) });
const confirmPasswordsMatch = (schema) =>
  schema.refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const clientSchema = confirmPasswordsMatch(z.object({ role: z.literal("client"), ...account }));

const psychologistSchema = confirmPasswordsMatch(
  z.object({
    role: z.literal("psychologist"),
    ...account,
    title: pick(TITLES, "Choose your professional title."),
    specialization: pick(SPECIALIZATIONS, "Choose your main area of practice."),
  })
);

export function parseRegistration(body) {
  return (body?.role === "psychologist" ? psychologistSchema : clientSchema).safeParse(body);
}

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export function fieldErrors(error) {
  const out = {};
  for (const issue of error.issues) out[issue.path[0]] ??= issue.message;
  return out;
}
