import { SPECIALIZATIONS } from "@/lib/options.mjs";
import { BOOKABLE_THRESHOLD } from "@/lib/profile";

export const EMERGENCY_NUMBER = "1122"; // confirm the right number for your region before launch
export { PAGE_SIZE, FEE_CAPS, SORTS, LANG_ABBR } from "@/lib/search-options.mjs";
import { FEE_CAPS, SORTS } from "@/lib/search-options.mjs";

/** Who may be shown to clients: verified, at least 80% complete, account active. */
export const visibleWhere = {
  verificationStatus: "approved",
  profileStrength: { gte: BOOKABLE_THRESHOLD },
  user: { status: "active" },
};

const byExp = { experienceYears: { sort: "desc", nulls: "last" } };
export const ORDER = {
  recommended: [{ profileStrength: "desc" }, byExp, { userId: "asc" }],
  experience: [byExp, { userId: "asc" }],
  fee_low: [{ consultationFee: "asc" }, { userId: "asc" }],
  fee_high: [{ consultationFee: "desc" }, { userId: "asc" }],
  newest: [{ user: { createdAt: "desc" } }, { userId: "asc" }],
};

export const CARD_SELECT = {
  userId: true, title: true, bio: true, institution: true, languages: true, photoUrl: true,
  consultationFee: true, sessionDuration: true, acceptsInstant: true,
  user: { select: { fullName: true } },
  specializations: { select: { isPrimary: true, specialization: { select: { name: true } } }, orderBy: { isPrimary: "desc" } },
  qualifications: {
    where: { type: "degree" }, take: 1,
    orderBy: { year: { sort: "desc", nulls: "last" } },
    select: { title: true, institution: true },
  },
};

/** Turns raw URL params into safe, validated filters. */
export function parseSearch(sp) {
  const s = (k) => String(sp[k] ?? "");
  return {
    q: s("q").trim().slice(0, 80),
    spec: SPECIALIZATIONS.includes(s("spec")) ? s("spec") : "",
    langs: [...new Set(s("lang").split(",").map((language) => language.trim()).filter(
      (language) => language.length >= 2 && language.length <= 40
    ))].slice(0, 9),
    exp: [5, 10].includes(Number(s("exp"))) ? Number(s("exp")) : 0,
    fee: FEE_CAPS.includes(Number(s("fee"))) ? Number(s("fee")) : 0,
    avail: s("avail") === "1",
    sort: SORTS[s("sort")] ? s("sort") : "recommended",
    page: Math.max(1, parseInt(s("page")) || 1),
  };
}

export function buildWhere(f) {
  const ci = (v) => ({ contains: v, mode: "insensitive" });
  const AND = [];
  if (f.q) AND.push({ OR: [
    { user: { fullName: ci(f.q) } },
    { title: ci(f.q) },
    { specializations: { some: { specialization: { name: ci(f.q) } } } },
  ] });
  if (f.spec) AND.push({ specializations: { some: { specialization: { name: f.spec } } } });
  if (f.langs.length) AND.push({ languages: { hasSome: f.langs } });
  if (f.exp) AND.push({ experienceYears: { gte: f.exp } });
  if (f.fee) AND.push({ consultationFee: { lte: f.fee } });
  if (f.avail) AND.push({ acceptsInstant: true });
  return { ...visibleWhere, AND };
}

export function searchHref(f, page = 1, basePath = "/dashboard/psychologists") {
  const q = new URLSearchParams();
  if (f.q) q.set("q", f.q);
  if (f.spec) q.set("spec", f.spec);
  if (f.langs.length) q.set("lang", f.langs.join(","));
  if (f.exp) q.set("exp", f.exp);
  if (f.fee) q.set("fee", f.fee);
  if (f.avail) q.set("avail", "1");
  if (f.sort !== "recommended") q.set("sort", f.sort);
  if (page > 1) q.set("page", page);
  const s = q.toString();
  return `${basePath}${s ? `?${s}` : ""}`;
}
