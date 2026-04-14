import { useState, useEffect } from 'react';

const ADMIN_USERNAME = "whitesalontirur@gmail.com";
const ADMIN_PASSWORD = "whitesalon@1234";
const SESSION_KEY = "ws_admin_session";

export const useAdminAuth = () => {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem(SESSION_KEY) === "true";
  });

  const login = (username: string, pass: string): boolean => {
    if (username === ADMIN_USERNAME && pass === ADMIN_PASSWORD) {
      setIsAdmin(true);
      localStorage.setItem(SESSION_KEY, "true");
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAdmin(false);
    localStorage.removeItem(SESSION_KEY);
  };

  return { isAdmin, login, logout };
};
