"use client";

import { useAuthUiStore } from "@/lib/Zustand/auth";
import { Dispatch, SetStateAction, useEffect } from "react";

type Props = {
  ShowAuthPopup: Dispatch<SetStateAction<boolean>>;
};

export default function useAuthGuard({ ShowAuthPopup }: Props) {
  const isAuthenticated = useAuthUiStore((s) => s.isAuthenticated);
  const isChecking = useAuthUiStore((s) => s.isChecking);
  const token = useAuthUiStore((s) => s.token);
  const checkSession = useAuthUiStore((s) => s.checkSession);
  const sendAuthRequest = useAuthUiStore((s) => s.sendAuthRequest);
  const createSession = useAuthUiStore((s) => s.createSession);
  const logout = useAuthUiStore((s) => s.logout);
  const msg = useAuthUiStore((s) => s.msg);

  useEffect(() => {
    let active = true;

    const verifyAuthentication = async () => {
      const authenticated = await checkSession();
      if (!active) return;
      ShowAuthPopup(!authenticated);
    };

    void verifyAuthentication();

    return () => {
      active = false;
    };
  }, [token, checkSession, ShowAuthPopup]);

  return { isAuthenticated, isChecking, sendAuthRequest, createSession, logout, msg };
}
