/**
 * Server-side PDF proxy for the master resume.
 * Fetches the resume from a private upstream URL stored in RESUME_PDF_URL
 * so upstream storage URLs and credentials are never exposed to clients.
 */
export async function GET(request) {
    const upstreamUrl = process.env.RESUME_PDF_URL;
    if (!upstreamUrl) {
        console.error('Missing RESUME_PDF_URL environment variable');
        return new Response('Resume PDF is currently unavailable.', {
            status: 503,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'no-store'
            }
        });
    }

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            method: 'GET',
            signal: request.signal,
            redirect: 'follow'
        });

        if (!upstreamRes.ok || !upstreamRes.body) {
            console.error(`Upstream resume fetch failed with status ${upstreamRes.status}`);
            return new Response('Unable to retrieve resume PDF.', {
                status: 502,
                headers: {
                    'Content-Type': 'text/plain; charset=utf-8',
                    'Cache-Control': 'no-store'
                }
            });
        }

        const headers = new Headers({
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="Konatham_Komal_Eshwara_Kumar_CV.pdf"',
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
        });

        const contentLength = upstreamRes.headers.get('content-length');
        if (contentLength) {
            headers.set('Content-Length', contentLength);
        }

        return new Response(upstreamRes.body, {
            status: 200,
            headers
        });
    } catch (err) {
        console.error('Error proxying resume PDF:', err?.message || err);
        return new Response('Unable to retrieve resume PDF.', {
            status: 502,
            headers: {
                'Content-Type': 'text/plain; charset=utf-8',
                'Cache-Control': 'no-store'
            }
        });
    }
}
