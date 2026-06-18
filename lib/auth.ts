"use client";

import { AdminProfile } from "./types";

const TOKEN_KEY = "glamour_token";
const USER_KEY = "glamour_user";
const ROLE_KEY = "glamour_role";

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
  document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=${60 * 60 * 24}`;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setUser(profile: AdminProfile | { email: string; role: string }) {
  localStorage.setItem(USER_KEY, JSON.stringify(profile));
}

export function getUser<T = AdminProfile>(): T | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setRole(role: string) {
  localStorage.setItem(ROLE_KEY, role);
  document.cookie = `${ROLE_KEY}=${role}; path=/; max-age=${60 * 60 * 24}`;
}

export function getRole(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ROLE_KEY);
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(ROLE_KEY);
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`;
  document.cookie = `${ROLE_KEY}=; path=/; max-age=0`;
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
