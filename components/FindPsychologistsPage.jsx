import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PAGE_SIZE, ORDER, CARD_SELECT, parseSearch, buildWhere, searchHref } from "@/lib/search";
import PsychologistCard from "@/components/PsychologistCard";
import { SearchBar, Filters, SortSelect } from "@/app/dashboard/psychologists/SearchControls";

const POPULAR = ["Anxiety", "Depression", "Stress management", "Relationship & marriage", "Trauma & PTSD"]
  .sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));

function pageList(page, pages) {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const out = [];
  [...set].sort((a, b) => a - b).forEach((n, i, arr) => {
    if (i && n - arr[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export default async function FindPsychologistsPage({
  searchParams,
  basePath,
  homeHref = "/dashboard",
  homeLabel = "Back to dashboard",
}) {
  const f = parseSearch(await searchParams);
  const where = buildWhere(f);

  const [total, items] = await Promise.all([
    prisma.psychologistProfile.count({ where }),
    prisma.psychologistProfile.findMany({
      where, orderBy: ORDER[f.sort], skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: CARD_SELECT,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total ? (f.page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(total, f.page * PAGE_SIZE);
  const filtered = f.q || f.spec || f.avail || f.exp || f.fee || f.langs.length;

  return (
    <div className="c-find-page">
      <header className="c-find-hero">
        <div className="c-find-hero-inner">
          <span className="c-find-badge">Every psychologist here has been verified by our team.</span>
          <h1 id="find-heading">Find the right psychologist for you —<br /> and talk today.</h1>

          <SearchBar key={`${f.q}|${f.spec}`} q={f.q} spec={f.spec} />
          <div className="c-popular">
            <span>Popular:</span>
            {POPULAR.map((s) => (
              <Link key={s} href={searchHref({ ...f, spec: s, page: 1 }, 1, basePath)} className={f.spec === s ? "on" : ""}>{s}</Link>
            ))}
          </div>
        </div>
      </header>

      <div className="c-find-content">
        <div className="c-search-body">
          <Filters f={f} />

          <section aria-live="polite">
            <div className="c-results-head">
              <div>
                <h2>{total} verified psychologist{total === 1 ? "" : "s"}</h2>
                <p>{total ? `Showing ${from}–${to}` : "No matches"}{filtered ? " for your search" : ""}</p>
              </div>
              <SortSelect value={f.sort} />
            </div>

            {items.length === 0 ? (
              <div className="c-emptybox">
                <strong>{filtered ? "No psychologists match these filters" : "No psychologists are available yet"}</strong>
                <p>{filtered
                  ? "Try removing a filter or searching for a broader concern."
                  : "Registered psychologists appear here after their profiles are complete and approved."}</p>
                <Link href={filtered ? searchHref(f, 1, basePath) : homeHref} className="c-btn solid">
                  {filtered ? "Clear everything" : homeLabel}
                </Link>
              </div>
            ) : (
              <div className="c-grid">{items.map((p) => <PsychologistCard key={p.userId} p={p} profileBasePath={basePath} />)}</div>
            )}

            {pages > 1 && (
              <nav className="c-pager" aria-label="Pagination">
                {f.page > 1 && <Link href={searchHref(f, f.page - 1, basePath)} className="c-btn">Previous</Link>}
                {pageList(f.page, pages).map((n, i) =>
                  n === "…" ? <span key={`e${i}`}>…</span> : (
                    <Link key={n} href={searchHref(f, n, basePath)} className={`c-num ${n === f.page ? "on" : ""}`}
                      aria-current={n === f.page ? "page" : undefined}>{n}</Link>
                  )
                )}
                {f.page < pages && <Link href={searchHref(f, f.page + 1, basePath)} className="c-btn">Next</Link>}
              </nav>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
