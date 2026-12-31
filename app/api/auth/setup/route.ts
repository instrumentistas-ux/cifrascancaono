import { NextRequest, NextResponse } from 'next/server';
import { claimInitialAdminCredential, issueBearerToken } from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const result = await claimInitialAdminCredential(email, password);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const token = issueBearerToken(result.user);
  return NextResponse.json({
    token,
    user: result.user,
  });
}
