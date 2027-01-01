"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase/client";
import { getRepositories } from "@/lib/repositories";
import type {
  Permission,
  Studio,
  StudioMembership,
  UserProfile,
} from "@/lib/domain/types";
import { hasPermission } from "@/lib/domain/permissions";
import { nowIso } from "@/lib/utils";

const ACTIVE_STUDIO_KEY = "lensflow_active_studio_id";

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  configured: boolean;
  memberships: StudioMembership[];
  studios: Studio[];
  activeStudio: Studio | null;
  activeMembership: StudioMembership | null;
  switchStudio: (studioId: string) => void;
  refreshWorkspaces: () => Promise<void>;
  can: (permission: Permission) => boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memberships, setMemberships] = useState<StudioMembership[]>([]);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [activeStudioId, setActiveStudioId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadWorkspaces = useCallback(async (user: User) => {
    const repos = getRepositories();
    const userProfile: UserProfile = {
      id: user.uid,
      email: user.email ?? "",
      display_name: user.displayName || user.email?.split("@")[0] || "Photographer",
      photo_url: user.photoURL ?? undefined,
      email_verified: user.emailVerified,
      created_at: nowIso(),
      updated_at: nowIso(),
    };

    try {
      const existing = await repos.users.getById(user.uid);
      if (!existing) {
        await repos.users.upsert(userProfile);
        setProfile(userProfile);
      } else {
        setProfile(existing);
      }

      const mems = await repos.memberships.listByUser(user.uid);
      const activeMems = mems.filter((m) => m.status === "active");
      setMemberships(activeMems);

      const loadedStudios = (
        await Promise.all(
          activeMems.map((m) => repos.studios.getById(m.studio_id))
        )
      ).filter((s): s is Studio => Boolean(s));
      setStudios(loadedStudios);

      const storedId =
        typeof window !== "undefined"
          ? window.localStorage.getItem(ACTIVE_STUDIO_KEY)
          : null;
      const validStored = loadedStudios.find((s) => s.id === storedId);
      const nextId = validStored?.id ?? loadedStudios[0]?.id ?? null;
      setActiveStudioId(nextId);
      if (nextId && typeof window !== "undefined") {
        window.localStorage.setItem(ACTIVE_STUDIO_KEY, nextId);
      }
    } catch (err) {
      console.error("Failed to load LensFlow workspaces:", err);
      setProfile(userProfile);
      setMemberships([]);
      setStudios([]);
      setActiveStudioId(null);
    }
  }, []);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }

    const { auth } = getFirebaseServices();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadWorkspaces(user);
      } else {
        setProfile(null);
        setMemberships([]);
        setStudios([]);
        setActiveStudioId(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [configured, loadWorkspaces]);

  const refreshWorkspaces = useCallback(async () => {
    if (firebaseUser) {
      await loadWorkspaces(firebaseUser);
    }
  }, [firebaseUser, loadWorkspaces]);

  const switchStudio = useCallback((studioId: string) => {
    setActiveStudioId(studioId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_STUDIO_KEY, studioId);
    }
  }, []);

  const activeStudio = useMemo(
    () => studios.find((s) => s.id === activeStudioId) ?? studios[0] ?? null,
    [studios, activeStudioId]
  );

  const activeMembership = useMemo(
    () =>
      memberships.find((m) => m.studio_id === activeStudio?.id) ??
      memberships[0] ??
      null,
    [memberships, activeStudio]
  );

  const can = useCallback(
    (permission: Permission) =>
      hasPermission(activeMembership?.permissions, permission),
    [activeMembership]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const { auth } = getFirebaseServices();
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const { auth } = getFirebaseServices();
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async () => {
    const { auth } = getFirebaseServices();
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { auth } = getFirebaseServices();
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const signOut = useCallback(async () => {
    const { auth } = getFirebaseServices();
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(ACTIVE_STUDIO_KEY);
    }
    await firebaseSignOut(auth);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        configured,
        memberships,
        studios,
        activeStudio,
        activeMembership,
        switchStudio,
        refreshWorkspaces,
        can,
        signIn,
        signUp,
        signInWithGoogle,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
