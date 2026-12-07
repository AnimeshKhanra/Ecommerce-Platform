"use client";
import { useEffect, type ReactNode } from "react";
import { useAuthStore } from "@/store/auth.store";

export default function AuthInitializer({ children }: { children: ReactNode }) {
  const initialized = useAuthStore(s => s.initialized);
  const error = useAuthStore(s => s.initializationError);
  const initialize = useAuthStore(s => s.initialize);
  useEffect(() => { void initialize(); }, [initialize]);
  if (error && !initialized) return <div className="p-8 text-center">
    <p>Unable to connect. Please retry.</p>
    <button className="mt-4 underline" onClick={() => void initialize()}>Retry</button>
  </div>;
  if (!initialized) return <div className="p-8 text-center" role="status">Loading session...</div>;
  return <>{children}</>;
}
