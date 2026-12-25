import { llmsTxt, textResponse } from '@/lib/llms'

// Built once at build time, like the rest of the site
export const dynamic = 'force-static'

export async function GET() {
    return textResponse(await llmsTxt())
}
