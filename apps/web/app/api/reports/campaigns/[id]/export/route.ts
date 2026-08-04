import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:4000/api/v1';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get('email_marketing_session')?.value;

  const searchParams = request.nextUrl.searchParams.toString();
  const query = searchParams ? `?${searchParams}` : '';

  const response = await fetch(
    `${API_URL}/reports/campaigns/${id}/export${query}`,
    {
      headers: {
        ...(sessionToken && {
          Cookie: `email_marketing_session=${sessionToken}`,
        }),
      },
    },
  );

  if (!response.ok) {
    return new NextResponse('Failed to export report', {
      status: response.status,
    });
  }

  const csvContent = await response.text();
  const disposition =
    response.headers.get('Content-Disposition') ||
    `attachment; filename="campaign_report_${id}.csv"`;

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': disposition,
    },
  });
}
