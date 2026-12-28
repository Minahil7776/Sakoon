"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Loader from "./Loader";

export default function NavigationLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname ?? ""}?${searchParams.toString()}`;
  const currentRoute = useRef(routeKey);
  const pendingTimer = useRef(null);
  const [pending, setPending] = useState(false);

  currentRoute.current = routeKey;

  useEffect(() => {
    window.clearTimeout(pendingTimer.current);
    pendingTimer.current = null;
    setPending(false);
  }, [routeKey]);

  useEffect(() => {
    function showFor(url) {
      if (url.origin !== window.location.origin) return;
      const target = `${url.pathname}?${url.searchParams.toString()}`;
      if (target === currentRoute.current) return;

      window.clearTimeout(pendingTimer.current);
      pendingTimer.current = window.setTimeout(() => {
        if (target !== currentRoute.current) setPending(true);
      }, 250);
    }

    function onClick(event) {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      showFor(new URL(link.href, window.location.href));
    }

    function onSubmit(event) {
      if (event.defaultPrevented || !(event.target instanceof HTMLFormElement)) return;
      const form = event.target;
      if (form.method.toLowerCase() === "dialog" || form.target === "_blank") return;
      const url = new URL(form.action, window.location.href);
      if (form.method.toLowerCase() === "get") {
        new FormData(form).forEach((value, key) => {
          if (typeof value === "string") url.searchParams.append(key, value);
        });
      }
      showFor(url);
    }

    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      window.clearTimeout(pendingTimer.current);
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  return pending ? <Loader text="Loading page..." /> : null;
}
