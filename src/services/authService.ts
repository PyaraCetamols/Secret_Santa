import {
  autoSignIn,
  fetchUserAttributes,
  getCurrentUser as getCognitoUser,
  resetPassword,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import { mockDb } from '../mocks/mockServerDb';
import type { User } from '../types';
import { ensureAmplifyConfigured, isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest, getOptionalIdToken } from './aws/apiClient';
import type { AuthService } from './contracts';

async function loadCognitoProfile(): Promise<User | null> {
  const token = await getOptionalIdToken();
  if (!token) return null;

  try {
    return await apiRequest<User>('/me');
  } catch {
    try {
      const [cognitoUser, attrs] = await Promise.all([
        getCognitoUser(),
        fetchUserAttributes(),
      ]);
      const email = attrs.email ?? '';
      return {
        id: cognitoUser.userId,
        name: attrs.name || email.split('@')[0] || 'Secret Santa Guest',
        email,
        city: attrs['custom:city'],
      };
    } catch {
      return null;
    }
  }
}

function mapCognitoError(err: unknown, fallback: string): Error {
  if (err instanceof Error) {
    return new Error(err.message || fallback);
  }
  return new Error(fallback);
}

export const authService: AuthService = {
  async login(email, password) {
    if (!isRealBackendEnabled()) {
      return mockDb.login(email, password);
    }
    ensureAmplifyConfigured();
    const username = email.trim().toLowerCase();
    try {
      const res = await signIn({ username, password }).catch(async (err: unknown) => {
        if (err instanceof Error && err.name === 'UserAlreadyAuthenticatedException') {
          await signOut();
          return signIn({ username, password });
        }
        throw err;
      });
      if (!res.isSignedIn) {
        throw new Error('Additional sign-in verification is required.');
      }
      const user = await loadCognitoProfile();
      if (!user) {
        throw new Error('Signed in, but failed to load your profile.');
      }
      return user;
    } catch (err) {
      throw mapCognitoError(err, 'Email or password does not match an existing account.');
    }
  },

  async signup(data) {
    if (!isRealBackendEnabled()) {
      return mockDb.signup(data);
    }
    ensureAmplifyConfigured();
    const username = data.email.trim().toLowerCase();
    const userAttributes: Record<string, string> = {
      email: username,
      name: data.name.trim(),
    };
    if (data.city?.trim()) {
      userAttributes['custom:city'] = data.city.trim();
    }

    try {
      const existingToken = await getOptionalIdToken();
      if (existingToken) {
        await signOut();
      }

      const res = await signUp({
        username,
        password: data.password,
        options: {
          userAttributes,
          autoSignIn: true,
        },
      });

      if (res.nextStep?.signUpStep === 'COMPLETE_AUTO_SIGN_IN') {
        await autoSignIn();
      } else {
        const token = await getOptionalIdToken();
        if (!token) {
          await signIn({ username, password: data.password });
        }
      }

      const user = await loadCognitoProfile();
      if (!user) {
        throw new Error('Account created, but unable to start your session.');
      }
      return user;
    } catch (err) {
      throw mapCognitoError(err, 'Unable to create your account.');
    }
  },

  async logout() {
    if (!isRealBackendEnabled()) {
      return mockDb.logout();
    }
    ensureAmplifyConfigured();
    await signOut();
  },

  async getCurrentUser() {
    if (!isRealBackendEnabled()) {
      return mockDb.getCurrentUser();
    }
    ensureAmplifyConfigured();
    return loadCognitoProfile();
  },

  async requestPasswordReset(email) {
    if (!isRealBackendEnabled()) {
      return mockDb.requestPasswordReset(email);
    }
    ensureAmplifyConfigured();
    const username = email.trim().toLowerCase();
    await resetPassword({ username });
    return {
      message: `If an account exists for ${username}, password reset instructions have been sent.`,
    };
  },

  async listDemoUsers() {
    if (!isRealBackendEnabled()) {
      return mockDb.listDemoUsers();
    }
    return [];
  },

  async switchDemoUser(userId) {
    if (!isRealBackendEnabled()) {
      return mockDb.switchDemoUser(userId);
    }
    throw new Error('Demo account switching is disabled when connected to AWS Cognito.');
  },
};
