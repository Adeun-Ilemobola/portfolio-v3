import { create } from "zustand";
import { api } from "@/lib/eden";
import { isAfter, isValid, parseISO, subMinutes } from "date-fns";

type MessageType = "error" | "success" | null;
type LocalStorageData = {
  token: string;
  expire: string;
};

export function parseSessionExpiry(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return isValid(value) ? value : null;
  }
  const isoParsed = parseISO(value);
  if (isValid(isoParsed)) {
    return isoParsed;
  }
  const fallback = new Date(value);
  return isValid(fallback) ? fallback : null;
}

type AuthUiState = {
  isAuthenticated: boolean;
  isChecking: boolean;
  expire: Date | null;
  token: string | null;
  createdAt: number | null;
  msg: {
    type: MessageType;
    content: string | null;
  };

  setSession: (token: string, expire: Date | string) => void;
  setMsg: (type: MessageType, content: string | null) => void;
  clearSession: () => void;
  logout: () => Promise<void>;
  checkSession: () => Promise<boolean>;
  createSession: (code: string) => Promise<boolean>;
  sendAuthRequest: () => Promise<boolean>;
};

export const useAuthUiStore = create<AuthUiState>((set, get) => ({
  isAuthenticated: false,
  isChecking: true,
  expire: null,
  token: null,
  createdAt: null,
  msg: {
    type: null,
    content: null,
  },

  setMsg: (type, content) => {
    set({
      msg: {
        type,
        content,
      },
    });
  },

  setSession: (token, expire) => {
    const parsedExpire = parseSessionExpiry(expire);
    if (!parsedExpire) {
      get().clearSession();
      return;
    }

    set({
      isAuthenticated: true,
      isChecking: false,
      token,
      expire: parsedExpire,
      createdAt: Date.now(),
    });

    if (typeof window !== "undefined") {
      const localData: LocalStorageData = {
        token,
        expire: parsedExpire.toISOString(),
      };
      localStorage.setItem("auth", JSON.stringify(localData));
    }
  },

  clearSession: () => {
    set({
      isAuthenticated: false,
      isChecking: false,
      token: null,
      expire: null,
      createdAt: null,
    });
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth");
    }
  },

  logout: async () => {
    try {
      await api.auth.session.logout.post();
    } catch {
      // Clear local credentials even if the server request fails or token already expired
    } finally {
      get().clearSession();
      get().setMsg("success", "Signed out.");
    }
  },

  checkSession: async () => {
    set({ isChecking: true });
    try {
      const { token, expire, createdAt, clearSession, setSession } = get();

      if (!token || expire == null || createdAt == null) {
        if (typeof window === "undefined") {
          set({ isChecking: false });
          return false;
        }

        const localToken = localStorage.getItem("auth");
        if (!localToken) {
          set({ isChecking: false });
          return false;
        }

        let parsed: LocalStorageData;
        try {
          parsed = JSON.parse(localToken) as LocalStorageData;
        } catch {
          clearSession();
          return false;
        }

        const expireAt = parseSessionExpiry(parsed?.expire);
        if (!parsed?.token || !expireAt || isAfter(new Date(), expireAt)) {
          clearSession();
          return false;
        }

        // Verify hydrated token against server before granting authenticated state
        try {
          const { data, error } = await api.auth.session.get();
          if (error || !data?.response?.token || !data?.response?.expire) {
            clearSession();
            return false;
          }

          setSession(data.response.token, data.response.expire);
          return true;
        } catch {
          clearSession();
          return false;
        }
      }

      const expireAt = parseSessionExpiry(expire);
      if (!expireAt || isAfter(new Date(), expireAt)) {
        clearSession();
        return false;
      }

      // Close to expiry -> ask server to confirm
      if (isAfter(new Date(), subMinutes(expireAt, 45))) {
        try {
          const { data, error } = await api.auth.session.get();

          if (error || !data?.response?.token || !data?.response?.expire) {
            clearSession();
            return false;
          }

          setSession(data.response.token, data.response.expire);
          return true;
        } catch {
          clearSession();
          return false;
        }
      }

      set({ isChecking: false });
      return true;
    } catch {
      get().clearSession();
      return false;
    }
  },

  sendAuthRequest: async () => {
    try {
      const { data, error } = await api.auth.session.request.post();

      if (data?.response) {
        get().clearSession();
        get().setMsg("success", "Login code sent to your email. Please check your inbox.");
        return true;
      }

      const errMsg =
        (error?.value as { message?: string } | undefined)?.message ??
        "Failed to send login code. Please try again.";
      get().clearSession();
      get().setMsg("error", errMsg);
      return false;
    } catch {
      get().clearSession();
      get().setMsg("error", "Unable to send login code right now. Please try again.");
      return false;
    }
  },

  createSession: async (code: string) => {
    try {
      const { data, error } = await api.auth.session.validate.post({
        loginCode: code.trim(),
      });

      if (data?.response?.token && data?.response?.expire) {
        const { token, expire } = data.response;
        get().setSession(token, expire);
        get().setMsg("success", "Authentication successful!");
        return true;
      }

      const errMsg =
        (error?.value as { message?: string } | undefined)?.message ??
        "Invalid login code. Please try again.";
      get().clearSession();
      get().setMsg("error", errMsg);
      return false;
    } catch {
      get().clearSession();
      get().setMsg("error", "An error occurred during authentication. Please try again.");
      return false;
    }
  },
}));
