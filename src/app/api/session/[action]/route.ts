import { NextResponse, type NextRequest } from 'next/server'
import { ACCESS_COOKIE, REFRESH_COOKIE, callBackend, failure, isForeign, readBody, type Tokens } from '@/lib/server/backend'

const COOKIE = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' } as const
const REFRESH_PATH = '/api/session'
const THIRTY_DAYS = 30 * 24 * 60 * 60

/** Signs in and out. Tokens stay in cookies that scripts on the page cannot read. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  if (isForeign(request)) return failure(403, 'FORBIDDEN', 'This request came from another site.')
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value
  switch ((await params).action) {
    case 'login': {
      const body = await readBody(request)
      return body ? signIn(await callBackend(request, '/auth/login', body)) : failure(413, 'INVALID_REQUEST', 'That is too large.')
    }
    case 'refresh': {
      if (!refreshToken) return signedOut(failure(401, 'UNAUTHORIZED', 'Please sign in to continue.'))
      const answer = await callBackend(request, '/auth/refresh', JSON.stringify({ refreshToken }))
      return answer.status === 401 ? signedOut(await relay(answer)) : signIn(answer)
    }
    case 'logout': {
      if (refreshToken) await callBackend(request, '/auth/logout', JSON.stringify({ refreshToken }))
      return signedOut(NextResponse.json({ success: true, message: 'Signed out.' }))
    }
    default:
      return failure(404, 'RESOURCE_NOT_FOUND', 'Not found.')
  }
}

async function signIn(answer: Response) {
  if (!answer.ok) return relay(answer)
  const { data, message } = (await answer.json()) as { data: Tokens; message: string }
  const response = NextResponse.json({ success: true, message })
  response.cookies.set(ACCESS_COOKIE, data.accessToken, { ...COOKIE, path: '/api', maxAge: data.expiresIn })
  response.cookies.set(REFRESH_COOKIE, data.refreshToken, { ...COOKIE, path: REFRESH_PATH, maxAge: THIRTY_DAYS })
  return response
}

function signedOut(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE, '', { ...COOKIE, path: '/api', maxAge: 0 })
  response.cookies.set(REFRESH_COOKIE, '', { ...COOKIE, path: REFRESH_PATH, maxAge: 0 })
  return response
}

async function relay(answer: Response) {
  return NextResponse.json(await answer.json(), { status: answer.status })
}
