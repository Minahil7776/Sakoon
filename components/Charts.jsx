import s from "./psych.module.css";

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  year: "numeric",
  month: "2-digit",
});

function monthParts(value) {
  const parts = monthFormatter.formatToParts(new Date(value));
  return {
    year: Number(parts.find((part) => part.type === "year").value),
    month: Number(parts.find((part) => part.type === "month").value),
  };
}

function lastSixMonths() {
  const { year, month } = monthParts(new Date());
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 6 + index, 1));
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: date.toLocaleString("en-PK", { month: "short", timeZone: "UTC" }),
    };
  });
}

function Bars({ title, data, show = (value) => value }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <figure className={s.panel}>
      <figcaption>{title}</figcaption>
      <ul className={s.bars} aria-label={title}>
        {data.map((item) => (
          <li key={item.label}>
            <b>{show(item.value)}</b>
            <i style={{ height: `${Math.max(3, (item.value / max) * 112)}px` }} />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function Donut({ title, parts }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  let start = 0;
  return (
    <figure className={s.panel}>
      <figcaption>{title}</figcaption>
      {total === 0 ? <p className={s.chartEmpty}>No sessions yet.</p> : (
        <div className={s.donut}>
          <svg viewBox="0 0 42 42" role="img" aria-label={`${total} sessions`}>
            {parts.map((part) => {
              const size = (part.value / total) * 100;
              const offset = 25 - start;
              start += size;
              return (
                <circle key={part.label} cx="21" cy="21" r="15.915" fill="none" stroke={part.color}
                  strokeWidth="6" strokeDasharray={`${size} ${100 - size}`} strokeDashoffset={offset} />
              );
            })}
            <text x="21" y="23.5" textAnchor="middle">{total}</text>
          </svg>
          <ul>
            {parts.map((part) => (
              <li key={part.label}><i style={{ background: part.color }} />{part.label}: <b>{part.value}</b></li>
            ))}
          </ul>
        </div>
      )}
    </figure>
  );
}

export default function Charts({ data, hours }) {
  const monthlyTotals = new Map();
  for (const appointment of data.recentCompleted) {
    const { year, month } = monthParts(appointment.scheduledAt);
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const total = monthlyTotals.get(key) ?? { sessions: 0, fees: 0 };
    total.sessions += 1;
    total.fees += appointment.amountPkr;
    monthlyTotals.set(key, total);
  }
  const months = lastSixMonths().map((month) => ({
    ...month,
    ...(monthlyTotals.get(month.key) ?? { sessions: 0, fees: 0 }),
  }));
  const current = months[5];
  const previous = months[4];
  const change = current.sessions - previous.sessions;
  const count = (status) => data.statusCounts[status] ?? 0;
  const modeCount = (mode) => data.modeCounts[mode] ?? 0;
  const weeklyHours = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, index) => ({
    label,
    value: hours.filter((item) => item.weekday === (index + 1) % 7)
      .reduce((sum, item) => sum + (item.endMinute - item.startMinute) / 60, 0),
  }));
  const currency = (amount) => `PKR ${Number(amount).toLocaleString("en-PK")}`;

  return (
    <>
      <div className={s.tiles}>
        <div className={s.panel}>
          <span>Completed sessions this month</span>
          <strong>{current.sessions}</strong>
          <small>{change >= 0 ? "+" : ""}{change} compared with last month</small>
        </div>
        <div className={s.panel}>
          <span>Fees this month</span>
          <strong>{currency(current.fees)}</strong>
          <small>From completed sessions</small>
        </div>
        <div className={s.panel}>
          <span>Clients seen</span>
          <strong>{data.clientsSeen}</strong>
          <small>All time</small>
        </div>
      </div>

      <div className={s.charts}>
        <Bars title="Completed sessions · last 6 months" data={months.map((month) => ({ label: month.label, value: month.sessions }))} />
        <Bars title="Fees · last 6 months (PKR)" data={months.map((month) => ({ label: month.label, value: month.fees }))}
          show={(value) => Number(value / 1000).toLocaleString("en-PK", { maximumFractionDigits: 1 })} />
        <Donut title="Session outcomes" parts={[
          { label: "Completed", color: "#1f7a73", value: count("completed") },
          { label: "Upcoming", color: "#9fd8cf", value: count("confirmed") + count("scheduled") },
          { label: "Cancelled", color: "#d9a15b", value: count("cancelled") },
        ]} />
        <Donut title="Video and audio sessions" parts={[
          { label: "Video", color: "#12302e", value: modeCount("video") },
          { label: "Audio", color: "#9fd8cf", value: modeCount("audio") },
        ]} />
        <Bars title="Hours open each week" data={weeklyHours} show={(value) => `${Number(value.toFixed(1))}h`} />
      </div>
    </>
  );
}
