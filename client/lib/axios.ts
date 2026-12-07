// import axios from "axios";

// // const api = axios.create({
// //   baseURL: process.env.NEXT_PUBLIC_API_URL,
// //   withCredentials: true,
// // });

// const api = axios.create({
//   baseURL:
//     typeof window === "undefined"
//       ? (process.env.INTERNAL_API_URL ??
//          process.env.NEXT_PUBLIC_API_URL)
//       : process.env.NEXT_PUBLIC_API_URL,
//   withCredentials: true,
// });


// api.interceptors.request.use((config) => {
//   if(typeof window !== "undefined"){
//     const authStorage = localStorage.getItem("auth-storage");

//     if(authStorage){
//       try {
//         const parsedAuth = JSON.parse(authStorage);

//         // console.log(parsedAuth?.state)
//         // console.log(parsedAuth?.state?.token)

//         const token = parsedAuth?.state?.token;
//         if(token){
//           config.headers.Authorization = `Bearer ${token}`;
//         }
//       } catch (error) {
//         console.error("Failed to parse auth storage:", error);
//       }
//     }
//   }

//   return config;
// });

// export default api;








import axios, { type InternalAxiosRequestConfig } from "axios";
import { useAuthStore } from "@/store/auth.store";

type AuthConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
  _sessionVersion?: number;
  _sentToken?: string | null;
};
const api = axios.create({
  baseURL: typeof window === "undefined"
    ? (process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL)
    : process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});
api.interceptors.request.use(config => {
  if (typeof window !== "undefined") {
    const c = config as AuthConfig;
    const { token, sessionVersion } = useAuthStore.getState();
    if (c._retried && c._sessionVersion !== sessionVersion) throw new Error("Session changed");
    c._sessionVersion = sessionVersion;
    c._sentToken = token;
    if (token) c.headers.set("Authorization", `Bearer ${token}`);
    else c.headers.delete("Authorization");
  }
  return config;
});
api.interceptors.response.use(response => response, async error => {
  const config = error.config as AuthConfig | undefined;
  if (typeof window === "undefined" || !config || config._retried ||
      error.response?.status !== 401 || !config._sentToken ||
      /\/auth\/(login|register|logout|refresh-token)(?:[/?#]|$)/.test(config.url ?? "")) throw error;
  const state = useAuthStore.getState();
  if (state.sessionVersion !== config._sessionVersion || !state.token) throw error;
  config._retried = true;
  if (state.token === config._sentToken) await state.refresh();
  if (useAuthStore.getState().sessionVersion !== config._sessionVersion) throw error;
  return api(config);
});
export default api;
