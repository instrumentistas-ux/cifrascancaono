import { NextRequest, NextResponse } from 'next/server';
import { getServerProjectorState, updateServerProjectorState } from '@/lib/server-projector';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
};

export async function GET(req: NextRequest) {
  const sinceParam = req.nextUrl.searchParams.get('since');
  const since = sinceParam ? Number(sinceParam) : 0;
  const current = getServerProjectorState();

  if (Number.isFinite(since) && since > 0 && current.updatedAt <= since) {
    return NextResponse.json(
      { unchanged: true, updatedAt: current.updatedAt },
      { headers: NO_STORE_HEADERS }
    );
  }

  return NextResponse.json({ projector: current }, { headers: NO_STORE_HEADERS });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: 'Requisição inválida.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json(
      { error: 'Dados do projetor inválidos.' },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const projector = updateServerProjectorState(body as Record<string, unknown>);
  return NextResponse.json({ projector }, { headers: NO_STORE_HEADERS });
}
