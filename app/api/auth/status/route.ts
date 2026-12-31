import { NextRequest, NextResponse } from 'next/server';
import {
  getConfiguredAdminEmail,
  isAdminCredentialConfigured,
  isEnvPasswordConfigured,
  verifyBearerHeader,
} from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const user = verifyBearerHeader(req.headers.get('authorization'));
  return NextResponse.json({
    adminEmail: getConfiguredAdminEmail(),
    isConfigured: isAdminCredentialConfigured(),
    source: isEnvPasswordConfigured() ? 'env' : isAdminCredentialConfigured() ? 'claimed' : 'none',
    user,
  });
}
