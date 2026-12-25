/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  clearCachedAccessToken,
  connectGoogleWorkspace,
  googleSignIn,
  initAuth,
  logout
} from '../firebase';

interface AuthContextValue {
  user: User | null;
  accessToken: string | null;
  authReady: boolean;
  isSigningIn: boolean;
  isConnectingWorkspace: boolean;
  authNotice: string | null;
  signIn: () => Promise<void>;
  connectWorkspace: () => Promise<void>;
  signOut: () => Promise<void>;
  invalidateAccessToken: () => void;
  clearNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthErrorMessage(error: unknown, isWorkspaceFlow: boolean): string {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();

  if (
    lower.includes('policy_enforced') ||
    lower.includes('advanced protection') ||
    lower.includes('admin_policy_enforced')
  ) {
    return 'Blocked by Google Advanced Protection (Error 400: policy_enforced). Advanced Protection prevents unverified apps from requesting Drive, Tasks, Slides, or Sheets access. You can still use the Cloud Vault, PDF export, and Case Walkthrough, or connect Workspace using a Google account without Advanced Protection.';
  }

  if (lower.includes('popup-closed-by-user')) {
    return isWorkspaceFlow
      ? 'Google Workspace connection popup was closed before completing.'
      : 'Sign-in popup was closed before completing.';
  }

  if (lower.includes('popup-blocked')) {
    return 'Pop-up blocked by your browser. Please allow pop-ups for this site and try again.';
  }

  if (isWorkspaceFlow) {
    return 'Google Workspace access could not be granted. If your account uses Google Advanced Protection, Google blocks unverified apps from accessing Drive, Tasks, Slides, or Sheets (Error 400: policy_enforced).';
  }

  return 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isConnectingWorkspace, setIsConnectingWorkspace] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth((signedInUser, token) => {
      setUser(signedInUser);
      setAccessToken(token);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setAuthReady(true);
    } catch (error) {
      console.error('Sign-in failed:', error);
      setAuthNotice(formatAuthErrorMessage(error, false));
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const connectWorkspace = useCallback(async () => {
    setIsConnectingWorkspace(true);
    setAuthNotice(null);
    try {
      const result = await connectGoogleWorkspace();
      setUser(result.user);
      setAccessToken(result.accessToken);
      setAuthReady(true);
      if (!result.accessToken) {
        setAuthNotice(
          'Google Workspace permission token was not returned. Please try again and approve the requested permissions.'
        );
      }
    } catch (error) {
      console.error('Workspace OAuth failed:', error);
      setAuthNotice(formatAuthErrorMessage(error, true));
    } finally {
      setIsConnectingWorkspace(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setAuthNotice(null);
  }, []);

  const invalidateAccessToken = useCallback(() => {
    clearCachedAccessToken();
    setAccessToken(null);
    setAuthNotice('Your Google Workspace session expired. Click Connect Google Workspace to reconnect.');
  }, []);

  const clearNotice = useCallback(() => setAuthNotice(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        authReady,
        isSigningIn,
        isConnectingWorkspace,
        authNotice,
        signIn,
        connectWorkspace,
        signOut,
        invalidateAccessToken,
        clearNotice
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
