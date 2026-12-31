import { NextRequest, NextResponse } from 'next/server';
import { verifyBearerHeader } from '@/lib/server-auth';

export async function GET(req: NextRequest) {
  const user = verifyBearerHeader(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  return NextResponse.json({ user });
}
