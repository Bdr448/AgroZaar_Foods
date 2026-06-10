import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const missingConfigMessage =
  "Supabase is not configured. Please set VITE_SUPABASE_URL to a valid https:// URL and VITE_SUPABASE_ANON_KEY in your hosting environment.";

function isValidHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export const isSupabaseConfigured = Boolean(
  supabaseUrl && supabaseAnonKey && isValidHttpUrl(supabaseUrl),
);

if (!isSupabaseConfigured) {
  console.warn(missingConfigMessage);
}

// Fallback in-memory storage for Supabase if localStorage is blocked by browser policies
const inMemoryStorage = (() => {
  const store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
  };
})();

function isLocalStorageAvailable() {
  try {
    const testKey = "__storage_test__";
    localStorage.setItem(testKey, testKey);
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function createUnavailableClient(): SupabaseClient {
  const reject = () => Promise.reject(new Error(missingConfigMessage));

  return {
    auth: {
      getSession: reject,
      signInWithPassword: reject,
      signOut: reject,
      onAuthStateChange: () => ({
        data: {
          subscription: {
            unsubscribe: () => {},
          },
        },
      }),
    },
    from: () => {
      throw new Error(missingConfigMessage);
    },
  } as unknown as SupabaseClient;
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage:
          typeof window !== "undefined" && isLocalStorageAvailable()
            ? localStorage
            : inMemoryStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : createUnavailableClient();
