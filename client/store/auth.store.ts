// import { create } from 'zustand';
// import { persist } from 'zustand/middleware';
// import api from '@/lib/axios';
// import { LoginPayload, RegisterPayload, User } from '@/types/auth.types';

// interface AuthState {
//   storeUser: User | null;
//   token: string | null;
//   loading: boolean;

//   setToken: (token: string) => void;
//   clearSession: () => void;

//   login: (data: LoginPayload) => Promise<void>;
//   register: (data: RegisterPayload) => Promise<void>;
//   logout: () => Promise<void>;
// }

// export const useAuthStore = create<AuthState>()(
//   persist(
//     (set) => ({
//       storeUser: null,
//       token: null,
//       loading: false,

//       setToken: (token) => {
//         set({ token });
//       },

//       clearSession: () => {
//         set({
//           storeUser: null,
//           token: null,
//         });
//       },

//       login: async (data) => {
//         set({ loading: true });

//         try {
//           const res = await api.post('/auth/login', data);

//           set({
//             storeUser: res.data.data.user || null,
//             token: res.data.data.accessToken || null,
//           });
//         } finally {
//           set({ loading: false });
//         }
//       },

//       register: async (data) => {
//         set({ loading: true });

//         try {
//           await api.post('/auth/register', data);
//         } finally {
//           set({ loading: false });
//         }
//       },

//       logout: async () => {
//         try {
//           await api.post('/auth/logout');
//         } catch {
//           // Even if the backend logout fails,
//           // clear the local authentication state.
//         }

//         set({
//           storeUser: null,
//           token: null,
//         });
//       }

//     }),
//     {
//       name: 'auth-storage',

//       partialize: (state) => ({
//         storeUser: state.storeUser,
//         token: state.token,
//       }),
//     }
//   )
// );




"use client";

import { create } from "zustand";
import axios from "axios";
import { authTransport } from "@/lib/authTransport";
import type { LoginPayload, RegisterPayload, User, LoginResponse } from "@/types/auth.types";

interface AuthState {
  storeUser: User | null;
  token: string | null;
  loading: boolean;
  initialized: boolean;
  initializationError: boolean;
  sessionVersion: number;
  setToken: (token: string) => void;
  clearSession: () => void;
  initialize: () => Promise<void>;
  refresh: () => Promise<string>;
  login: (data: LoginPayload) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

let logoutPending = false;
let refreshFlight: Promise<string> | null = null;
let initializationFlight: Promise<void> | null = null;
// Serialize cookie-mutating requests within this tab.
let cookieQueue: Promise<unknown> = Promise.resolve();
function serialize<T>(action: () => Promise<T>): Promise<T> {
  const result = cookieQueue.then(action, action);
  cookieQueue = result.then(() => undefined, () => undefined);
  return result;
}
function readSession(data: LoginResponse) {
  if (!data?.user?.id || !data.accessToken) throw new Error("Invalid authentication response");
  return { storeUser: data.user, token: data.accessToken };
}
function removeLegacyStorage() {
  if (typeof window !== "undefined") {
    try { localStorage.removeItem("auth-storage"); } catch { /* storage unavailable */ }
  }
}
export const useAuthStore = create<AuthState>()((set, get) => ({
  storeUser: null, token: null, loading: false,
  initialized: false, initializationError: false, sessionVersion: 0,
  setToken: (token) => set({ token }),
  clearSession: () => {
    removeLegacyStorage();
    set(s => ({ storeUser: null, token: null, sessionVersion: s.sessionVersion + 1 }));
  },
  refresh: () => {
    if (logoutPending) return Promise.reject(new Error("Logout in progress"));
    if (refreshFlight) return refreshFlight;
    const version = get().sessionVersion;
    refreshFlight = serialize(async () => {
      if (get().sessionVersion !== version) throw new Error("Session changed");
      try {
        const res = await authTransport.post("/auth/refresh-token");
        if (get().sessionVersion !== version) throw new Error("Session changed");
        const session = readSession(res.data.data);
        if (get().storeUser && get().storeUser?.id !== session.storeUser.id) {
          get().clearSession();
          throw new Error("Session account changed");
        }
        set(session);
        return session.token;
      } catch (error) {
        if (get().sessionVersion === version && axios.isAxiosError(error) && error.response?.status === 401) get().clearSession();
        throw error;
      }
    }).finally(() => { refreshFlight = null; });
    return refreshFlight;
  },
  initialize: () => {
    if (get().initialized) return Promise.resolve();
    if (initializationFlight) return initializationFlight;
    removeLegacyStorage();
    set({ initializationError: false });
    initializationFlight = get().refresh().then(() => {
      set({ initialized: true });
    }).catch(error => {
      if (axios.isAxiosError(error) && error.response?.status === 401) set({ initialized: true });
      else set({ initializationError: true });
    }).finally(() => { initializationFlight = null; });
    return initializationFlight;
  },
  login: async (data) => {
    set({ loading: true });
    try {
      await serialize(async () => {
        const res = await authTransport.post("/auth/login", data);
        const session = readSession(res.data.data);
        set(s => ({ ...session, initialized: true, sessionVersion: s.sessionVersion + 1 }));
      });
    } finally { set({ loading: false }); }
  },
  register: async (data) => {
    set({ loading: true });
    try { await authTransport.post("/auth/register", data); }
    finally { set({ loading: false }); }
  },
  logout: async () => {
    // Invalidate pending response retries immediately. Keep the cookie request
    // behind any in-flight refresh so it revokes the newly rotated cookie.
    logoutPending = true;
    get().clearSession();
    try {
      await serialize(async () => {
        get().clearSession();
        await authTransport.post("/auth/logout");
      });
    } finally { logoutPending = false; }
  },
}));
