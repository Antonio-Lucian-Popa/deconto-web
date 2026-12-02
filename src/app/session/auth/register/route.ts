import { NextRequest, NextResponse } from 'next/server';
import { getApiBaseUrl } from '@/lib/api-url';

type RegisterBody = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  companyName: string;
};

export async function POST(req: NextRequest) {
  const body = await req.json() as RegisterBody;
  const apiUrl = getApiBaseUrl();

  const res = await fetch(`${apiUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: body.email,
      password: body.password,
      firstName: body.firstName || undefined,
      lastName: body.lastName || undefined,
      companyName: body.companyName,
    }),
  });

  const data = await res.json().catch(() => ({})) as {
    accessToken?: string;
    refreshToken?: string;
    user?: unknown;
    message?: string;
  };

  if (!res.ok) {
    return NextResponse.json({ message: data.message ?? 'Registration failed' }, { status: res.status });
  }

  const response = NextResponse.json({ accessToken: data.accessToken, user: data.user }, { status: 201 });

  response.cookies.set('refreshToken', data.refreshToken ?? '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
