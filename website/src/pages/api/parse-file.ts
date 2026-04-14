import type { APIRoute } from 'astro';
import { createRequire } from 'module';

// Use createRequire for CommonJS-style imports in ESM Astro SSR
const require = createRequire(import.meta.url);

async function extractPdfText(buffer: Buffer): Promise<string> {
    try {
        // pdfjs-dist legacy/build/pdf.js is CJS-compatible
        const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');
        
        // Disable worker for server-side usage
        pdfjsLib.GlobalWorkerOptions.workerSrc = '';
        
        const uint8Array = new Uint8Array(buffer);
        const standardFontDataUrl = require('path').join(
            require('url').fileURLToPath(import.meta.url),
            '../../../../node_modules/pdfjs-dist/standard_fonts/'
        ) + '/';

        const loadingTask = pdfjsLib.getDocument({ 
            data: uint8Array,
            useSystemFonts: true,
            disableFontFace: true,
            standardFontDataUrl,
        });

        const pdf = await loadingTask.promise;
        const pageTexts: string[] = [];

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageText = content.items
                .map((item: any) => item.str ?? '')
                .join(' ');
            pageTexts.push(pageText);
        }

        return pageTexts.join('\n\n').trim();
    } catch (e: any) {
        throw new Error(`PDF extraction error: ${e.message}`);
    }
}

async function extractDocxText(buffer: Buffer): Promise<string> {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? '';
}

export const POST: APIRoute = async ({ request }) => {
    try {
        const authHeader = request.headers.get('Authorization');
        const webSecret = process.env.WEB_APP_SECRET || 'feynman';

        if (!authHeader || authHeader !== `Bearer ${webSecret}`) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
        }

        const formData = await request.formData();
        const file = formData.get('file') as File | null;

        if (!file) {
            return new Response(JSON.stringify({ error: 'No file provided' }), { status: 400 });
        }

        const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        let text = '';

        if (ext === 'txt' || ext === 'md') {
            text = buffer.toString('utf-8');

        } else if (ext === 'pdf') {
            text = await extractPdfText(buffer);

        } else if (ext === 'doc' || ext === 'docx') {
            text = await extractDocxText(buffer);

        } else {
            return new Response(JSON.stringify({
                error: `Unsupported file: .${ext}. Supported: pdf, doc, docx, txt, md`
            }), { status: 400 });
        }

        const trimmed = text.trim().slice(0, 200_000);

        return new Response(JSON.stringify({
            text: trimmed,
            chars: trimmed.length,
            name: file.name
        }), { headers: { 'Content-Type': 'application/json' } });

    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}
