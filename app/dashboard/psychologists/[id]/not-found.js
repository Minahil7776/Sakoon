import Link from "next/link";

export default function NotFound() {
  return (
    <div className="c-emptybox" style={{ marginTop: 40 }}>
      <strong>This profile isn’t available</strong>
      <p>The psychologist may no longer be listed. Browse other verified psychologists instead.</p>
      <Link href="/dashboard/psychologists" className="c-btn solid">Find a psychologist</Link>
    </div>
  );
}
