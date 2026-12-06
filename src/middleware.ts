import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const AI_BOT_AGENTS = [
  'GPTBot',
  'ChatGPT-User',
  'Google-Extended',
  'ClaudeBot',
  'anthropic-ai',
  'CCBot',
  'PerplexityBot',
  'Bytespider',
];

export function middleware(request: NextRequest) {
  const userAgent = request.headers.get('user-agent') || '';

  // Chặn các trình thu thập dữ liệu của AI bên ngoài đọc link phòng đấu trường
  if (AI_BOT_AGENTS.some((bot) => userAgent.toLowerCase().includes(bot.toLowerCase()))) {
    return new NextResponse('Access Denied: AI Crawlers are blocked.', { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/arena/:path*', '/api/:path*'],
};