"use client";

import { useCallback, useEffect, useState } from "react";

export function useAppointments(poll = 5000) {
  const [list, setList] = useState([]);
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/appointments", { cache: "no-store" });
      if (response.ok) setList(await response.json());
    } catch {
      setList([]);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, poll);
    return () => clearInterval(timer);
  }, [load, poll]);

  return [list, load];
}

export const SLOT_LIST = ["10:00 AM", "11:15 AM", "1:00 PM", "2:00 PM", "3:15 PM", "4:30 PM", "6:00 PM"];

export function days(count = 7) {
  const result = [];
  const now = new Date();
  for (let i = 1; i <= count; i += 1) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    result.push({
      iso: new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(date),
      label: new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "Asia/Karachi",
      }).format(date),
    });
  }
  return result;
}
