import { NextRequest, NextResponse } from 'next/server';
import {
  isAdminCredentialConfigured,
  issueBearerToken,
  verifyAdminCredentials,
} from '@/lib/server-auth';

export async function POST(req: NextRequest) {
  let body: { email?: unknown; password?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Requisição inválida.' }, { status: 400 });
  }

  const email = typeof body.email === 'string' ? body.email : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email.trim() || !password) {
    return NextResponse.json(
      { error: 'Informe e-mail e senha para entrar.' },
      { status: 400 }
    );
  }

  if (!isAdminCredentialConfigured()) {
    return NextResponse.json(
      {
        error: 'A senha do administrador ainda não foi configurada. Faça a configuração inicial.',
        needsSetup: true,
      },
      { status: 409 }
    );
  }

  const user = await verifyAdminCredentials(email, password);
  if (!user) {
    return NextResponse.json(
      { error: 'E-mail ou senha inválidos.' },
      { status: 401 }
    );
  }

  const token = issueBearerToken(user);
  return NextResponse.json({
    token,
    user,
  });
}
