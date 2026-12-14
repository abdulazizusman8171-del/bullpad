import AdminPanel from "@/components/AdminPanel";

export const metadata = { title: "Admin", robots: { index: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-3xl font-black">Admin</h1>
      <AdminPanel />
    </div>
  );
}
