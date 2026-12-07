// // "use client";

// // import { useEffect } from "react";
// // import { useRouter } from "next/navigation";
// // import { useAuthStore } from "@/store/auth.store";

// // export default function ProtectedRoute({
// //   children,
// // }: {
// //   children: React.ReactNode;
// // }) {
// //   const router = useRouter();
// //   const { token } = useAuthStore();

// //   useEffect(() => {
// //     if (!token) {
// //       router.push("/login");
// //     }
// //   }, [token, router]);

  
// //   if (!token) return null;

// //   return <>{children}</>;
// // }




// "use client";

// import {
//   useEffect,
//   useSyncExternalStore,
//   type ReactNode,
// } from "react";

// import {
//   useRouter,
//   usePathname,
// } from "next/navigation";

// import { useAuthStore } from "@/store/auth.store";
// import { Skeleton } from "@/components/ui/skeleton";

// interface ProtectedRouteProps {
//   children: ReactNode;
// }

// function subscribeToHydration(
//   callback: () => void
// ) {
//   const unsubscribeHydrate =
//     useAuthStore.persist.onHydrate(callback);

//   const unsubscribeFinish =
//     useAuthStore.persist.onFinishHydration(callback);

//   return () => {
//     unsubscribeHydrate();
//     unsubscribeFinish();
//   };
// }

// function getHydrationSnapshot() {
//   return useAuthStore.persist.hasHydrated();
// }

// function getServerSnapshot() {
//   return false;
// }

// export default function ProtectedRoute({
//   children,
// }: ProtectedRouteProps) {
//   const router = useRouter();
//   const pathname = usePathname();

//   const token = useAuthStore(
//     (state) => state.token
//   );

//   const hasHydrated = useSyncExternalStore(
//     subscribeToHydration,
//     getHydrationSnapshot,
//     getServerSnapshot
//   );

//   useEffect(() => {
//     if (hasHydrated && !token) {
//       router.replace(
//         `/login?redirect=${encodeURIComponent(pathname)}`
//       );
//     }
//   }, [hasHydrated, token, pathname, router]);

//   if (!hasHydrated || !token) {
//     return (
//       <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
//         <Skeleton className="h-8 w-48" />
//         <Skeleton className="h-32 w-full" />
//         <Skeleton className="h-32 w-full" />
//       </div>
//     );
//   }

//   return <>{children}</>;
// }






"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const token = useAuthStore(s => s.token);
  const initialized = useAuthStore(s => s.initialized);
  useEffect(() => {
    if (initialized && !token) router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
  }, [initialized, token, pathname, router]);
  if (!initialized || !token) return <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>;
  return <>{children}</>;
}
