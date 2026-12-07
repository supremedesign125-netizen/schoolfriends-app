import { supabase, supabaseConfigStatus } from '../configuration/supabase';
import { AuthLoginPayload, AuthRegistrationPayload, AuthSessionUser } from '../types';
import { IAuthService, ServiceResult } from './contracts';

function normalizeSenegalPhone(input: string): string {
  const digits = input.replace(/\s+/g, '');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('221') && digits.length === 12) return `+${digits}`;
  return `+221${digits}`;
}

function isEmailIdentifier(value: string): boolean {
  return value.includes('@');
}

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Identifiant ou mot de passe incorrect.';
  }
  if (lower.includes('user already registered')) {
    return 'Un compte existe déjà avec cet identifiant.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Ton adresse e-mail n’est pas encore confirmée. Vérifie ta boîte de réception.';
  }
  if (lower.includes('phone') && lower.includes('disabled')) {
    return 'L’inscription par téléphone (SMS) n’est pas encore activée sur ce projet Supabase. Utilise l’onglet E-mail ou active le fournisseur SMS dans Supabase Auth.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Trop de tentatives. Patiente quelques instants avant de réessayer.';
  }
  return message;
}

function readMetadataString(meta: Record<string, unknown>, key: string): string {
  const value = meta[key];
  return typeof value === 'string' ? value.trim() : '';
}

function mapSupabaseUserToSessionUser(user: {
  id: string;
  email?: string | null;
  phone?: string | null;
  user_metadata?: Record<string, unknown> | null;
}): AuthSessionUser {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;

  let firstName =
    readMetadataString(meta, 'first_name') || readMetadataString(meta, 'given_name');
  let lastName =
    readMetadataString(meta, 'last_name') || readMetadataString(meta, 'family_name');

  if (!firstName || !lastName) {
    const fullName =
      readMetadataString(meta, 'full_name') || readMetadataString(meta, 'name');
    if (fullName) {
      const parts = fullName.split(/\s+/).filter(Boolean);
      if (!firstName && parts.length > 0) {
        firstName = parts[0];
      }
      if (!lastName && parts.length > 1) {
        lastName = parts.slice(1).join(' ');
      }
    }
  }

  const avatarUrl =
    readMetadataString(meta, 'avatar_url') || readMetadataString(meta, 'picture');
  const birthDate = readMetadataString(meta, 'birth_date');
  const consentAcknowledged =
    typeof meta.consent_acknowledged === 'boolean' ? meta.consent_acknowledged : undefined;

  return {
    id: user.id,
    email: user.email ?? undefined,
    phone: user.phone ?? undefined,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    avatarUrl: avatarUrl || undefined,
    birthDate: birthDate || undefined,
    consentAcknowledged,
  };
}

export const supabaseAuthService: IAuthService = {
  async register(
    payload: AuthRegistrationPayload
  ): Promise<ServiceResult<{ requiresVerification: boolean; user?: AuthSessionUser }>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const metadata = {
        first_name: payload.firstName.trim(),
        last_name: payload.lastName.trim(),
        birth_date: payload.birthDate,
        consent_acknowledged: payload.minorConsentConfirmed || payload.acceptedTerms,
        accepted_terms: payload.acceptedTerms,
      };

      const response =
        payload.contactMethod === 'phone'
          ? await supabase.auth.signUp({
              phone: normalizeSenegalPhone(payload.phone ?? ''),
              password: payload.password,
              options: { data: metadata },
            })
          : await supabase.auth.signUp({
              email: (payload.email ?? '').trim().toLowerCase(),
              password: payload.password,
              options: {
                data: metadata,
                emailRedirectTo:
                  typeof window !== 'undefined' ? window.location.origin : undefined,
              },
            });

      if (response.error) {
        return {
          ok: false,
          errorMessage: mapSupabaseAuthError(response.error.message),
        };
      }

      const authUser = response.data.user;
      const hasActiveSession = Boolean(response.data.session);

      if (authUser && hasActiveSession) {
        // Crée immédiatement la ligne profil avec confidentialité par défaut et statut 'declared'
        const handleBase = `${payload.firstName.trim()}${payload.lastName.trim().slice(0, 1)}`.replace(
          /\s+/g,
          ''
        );
        await supabase.from('profiles').upsert(
          {
            id: authUser.id,
            first_name: payload.firstName.trim(),
            last_name: payload.lastName.trim(),
            handle: `${handleBase}_${authUser.id.slice(0, 4)}`,
            birth_date: payload.birthDate || null,
            is_minor: true,
            consent_acknowledged: payload.minorConsentConfirmed || payload.acceptedTerms,
            terms_accepted_at: new Date().toISOString(),
            school_verification_status: 'declared',
            is_private_profile: true,
            show_contact_info: false,
            allow_message_requests_from_non_friends: true,
          },
          { onConflict: 'id' }
        );
      }

      return {
        ok: true,
        data: {
          requiresVerification: !hasActiveSession,
          user: authUser ? mapSupabaseUserToSessionUser(authUser) : undefined,
        },
      };
    } catch {
      return {
        ok: false,
        errorMessage: 'Erreur réseau lors de l’inscription. Vérifie ta connexion.',
      };
    }
  },

  async login(
    payload: AuthLoginPayload
  ): Promise<ServiceResult<{ sessionReady: boolean; user?: AuthSessionUser }>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    try {
      const trimmed = payload.identifier.trim();
      const response = isEmailIdentifier(trimmed)
        ? await supabase.auth.signInWithPassword({
            email: trimmed.toLowerCase(),
            password: payload.password,
          })
        : await supabase.auth.signInWithPassword({
            phone: normalizeSenegalPhone(trimmed),
            password: payload.password,
          });

      if (response.error) {
        return {
          ok: false,
          errorMessage: mapSupabaseAuthError(response.error.message),
        };
      }

      const authUser = response.data.user;
      return {
        ok: true,
        data: {
          sessionReady: Boolean(response.data.session),
          user: authUser ? mapSupabaseUserToSessionUser(authUser) : undefined,
        },
      };
    } catch {
      return {
        ok: false,
        errorMessage: 'Erreur réseau lors de la connexion.',
      };
    }
  },

  async loginWithGoogle(): Promise<ServiceResult<{ redirected: boolean }>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage:
          'La connexion Google nécessite la configuration Supabase (VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY).',
      };
    }

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });

      if (error) {
        return {
          ok: false,
          errorMessage: mapSupabaseAuthError(error.message),
        };
      }

      return { ok: true, data: { redirected: true } };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible de lancer la connexion avec Google pour le moment.',
      };
    }
  },

  async requestPasswordReset(identifier: string): Promise<ServiceResult<{ sent: boolean }>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }

    const trimmed = identifier.trim();
    if (!isEmailIdentifier(trimmed)) {
      return {
        ok: false,
        errorMessage:
          'La réinitialisation par lien requiert une adresse e-mail. Pour un compte téléphone, utilise le code OTP configuré sur Supabase.',
      };
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed.toLowerCase(), {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });

      if (error) {
        return {
          ok: false,
          errorMessage: mapSupabaseAuthError(error.message),
        };
      }

      return { ok: true, data: { sent: true } };
    } catch {
      return {
        ok: false,
        errorMessage: 'Impossible d’envoyer la demande de réinitialisation.',
      };
    }
  },

  async getCurrentSessionUser(): Promise<AuthSessionUser | null> {
    if (!supabase) return null;
    try {
      const { data } = await supabase.auth.getSession();
      const u = data.session?.user;
      if (!u) return null;
      return mapSupabaseUserToSessionUser(u);
    } catch {
      return null;
    }
  },

  onAuthStateChange(callback: (user: AuthSessionUser | null) => void): () => void {
    if (!supabase) return () => {};
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      callback(u ? mapSupabaseUserToSessionUser(u) : null);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  },

  async logout(): Promise<ServiceResult<void>> {
    if (!supabase) {
      return {
        ok: false,
        unconfigured: true,
        errorMessage: supabaseConfigStatus.message,
      };
    }
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { ok: false, errorMessage: error.message };
    }
    return { ok: true };
  },
};
