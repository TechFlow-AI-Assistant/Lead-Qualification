import type { Request, Response, NextFunction } from 'express';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json';

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  provider: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: VerifiedFirebaseUser;
}

export function getFirebaseAdminAuth() {
  const projectId = firebaseConfig?.projectId;
  if (!projectId || projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId não configurado para verificação de tokens.');
  }
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export type TokenVerifierFn = (token: string) => Promise<DecodedIdToken>;

export function createRequireFirebaseAuthMiddleware(
  verifyFn?: TokenVerifierFn
) {
  return async function requireFirebaseAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        errorCode: 'auth_required',
        error: 'Autenticação Google (Firebase Auth) obrigatória. Faça login para executar esta operação.',
      });
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token || token.length < 20) {
      return res.status(401).json({
        success: false,
        errorCode: 'invalid_token',
        error: 'Token de autenticação inválido ou ausente.',
      });
    }

    try {
      const verifier: TokenVerifierFn =
        verifyFn || ((t: string) => getFirebaseAdminAuth().verifyIdToken(t));
      const decoded = await verifier(token);

      const provider = String(decoded.firebase?.sign_in_provider || 'unknown');
      if (provider === 'anonymous') {
        return res.status(403).json({
          success: false,
          errorCode: 'anonymous_forbidden',
          error: 'Sessões anônimas não têm permissão para acessar esta API.',
        });
      }
      if (decoded.email_verified !== true) {
        return res.status(403).json({
          success: false,
          errorCode: 'email_not_verified',
          error: 'É necessário usar uma conta Google com e-mail verificado.',
        });
      }

      req.authUser = {
        uid: decoded.uid,
        email: String(decoded.email || ''),
        emailVerified: true,
        provider,
      };
      return next();
    } catch (err: any) {
      return res.status(401).json({
        success: false,
        errorCode: 'token_verification_failed',
        error: 'Token Firebase inválido ou expirado. Faça login novamente.',
      });
    }
  };
}

export const requireFirebaseAuth = createRequireFirebaseAuthMiddleware();
