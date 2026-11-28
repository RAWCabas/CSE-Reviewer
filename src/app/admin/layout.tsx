import { notFound } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth/jwt";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getVerifiedSession();
  if (!session || !session.isAdmin) {
    notFound();
  }

  return <>{children}</>;
}
