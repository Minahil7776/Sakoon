import { requireAdmin } from "@/lib/admin";
import AdminTransferForm from "../AdminTransferForm";

export const metadata = { title: "Admin access — Sakoon Admin" };

export default async function AdminAccessPage() {
  await requireAdmin();

  return (
    <>
      <header className="a-head">
        <h1>Admin access</h1>
        <p>Transfer access to a replacement administrator. Only the new admin will remain active.</p>
      </header>
      <section className="a-panel a-admin-access">
        <div className="a-panel-head">
          <div>
            <h2>Transfer admin access</h2>
            <p className="a-sub">Enter the new administrator’s email and password.</p>
          </div>
        </div>
        <AdminTransferForm />
      </section>
    </>
  );
}
