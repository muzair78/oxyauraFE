import AuthGuard from "@/components/authentication/AuthGuard";
import AIMemory from "@/components/dashboard/AIMemory";

export default function AIMemoryPage() {
  return (
    <AuthGuard>
      <AIMemory />
    </AuthGuard>
  );
}
