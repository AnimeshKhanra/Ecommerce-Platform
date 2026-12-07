import axios from "axios";

// Separate transport: authentication requests never enter refresh interceptors.
export const authTransport = axios.create({
  baseURL: typeof window === "undefined"
    ? (process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL)
    : process.env.NEXT_PUBLIC_API_URL,
  withCredentials: true,
});
