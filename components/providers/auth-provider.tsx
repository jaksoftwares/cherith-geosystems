"use client";

import { createContext, useContext } from "react";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  role: string | null;
  avatar_url: string | null;
};

type AuthContextType = {
  profile: Profile | null;
  /** Kept for compatibility; the profile is loaded on the server, so this is always false. */
  loading: boolean;
};

const AuthContext = createContext<AuthContextType>({
  profile: null,
  loading: false,
});

/** Provides the signed-in admin's profile, fetched once by the server layout. */
export function AuthProvider({
  children,
  initialProfile,
}: {
  children: React.ReactNode;
  initialProfile: Profile | null;
}) {
  return <AuthContext.Provider value={{ profile: initialProfile, loading: false }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
