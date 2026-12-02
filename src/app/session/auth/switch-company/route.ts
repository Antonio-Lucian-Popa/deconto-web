import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/api-url';

// Switching company re-issues both tokens for the new company, so the refresh
// cookie has to be replaced here (it is httpOnly and not reachable from the client).
export async function POST(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json() as { companyId?: string };
  const apiUrl = getApiBaseUrl();

  const res = await fetch(`${apiUrl}/api/auth/switch-company`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authorization },
    body: JSON.stringify({ companyId: body.companyId }),
  });

  const data = await res.json().catch(() => ({})) as {
    accessToken?: string;
    refreshToken?: string;
    user?: unknown;
    message?: string;
  };

  if (!res.ok) {
    return NextResponse.json({ message: data.message ?? 'Switch failed' }, { status: res.status });
  }

  const response = NextResponse.json({ accessToken: data.accessToken, user: data.user });

  response.cookies.set('refreshToken', data.refreshToken ?? '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
