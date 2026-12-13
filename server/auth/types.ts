export type Role = "owner" | "admin" | "sales" | "editor" | "client";
export type Permission =
  | "crm.read" | "crm.write" | "proposals.write" | "proposals.approve" | "customers.read" | "customers.write"
  | "billing.read" | "billing.write" | "content.write" | "content.approve" | "automation.read" | "automation.write"
  | "analytics.read" | "settings.write";

export type Session = {
  userId: string;
  email: string;
  name: string;
  role: Role;
  /** 1 after password, 2 after the second factor. */
  aal: 1 | 2;
  mfaRequired: boolean;
  mfaEnrolled: boolean;
  permissions: Set<string>;
};

export type AuthIdentity = { userId: string; aal: 1 | 2; mfaEnrolled: boolean };

/** What the app needs from an identity provider. Local development and Supabase each implement it. */
export interface AuthAdapter {
  identity(): Promise<AuthIdentity | null>;
  signIn(email: string, password: string): Promise<{ ok: true; userId: string } | { ok: false }>;
  signOut(): Promise<void>;
  startMfa(email: string): Promise<{ secret: string; uri: string; factorId: string }>;
  verifyMfa(code: string, factorId?: string): Promise<boolean>;
  /** Creates the identity and returns its id. The person sets their own password through the returned or emailed link. */
  invite(email: string): Promise<{ userId: string; setupUrl: string | null }>;
  setPassword(password: string, setupToken?: string): Promise<boolean>;
  requestReset(email: string): Promise<{ setupUrl: string | null }>;
  revokeAll(userId: string): Promise<void>;
}
