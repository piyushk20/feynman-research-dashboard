import type { APIRoute } from 'astro';

interface ProviderConfig {
    name: string;
    apiKey: string | undefined;
    baseUrl: string;
    model: string;
    type: 'gemini' | 'openai' | 'anthropic';
}

export const POST: APIRoute = async ({ request }) => {
    try {
        const authHeader = request.headers.get('Authorization');
        const webSecret = process.env.WEB_APP_SECRET || 'feynman';
        
        if (!authHeader || authHeader !== `Bearer ${webSecret}`) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
        }

        const formData = await request.formData();
        const prompt = formData.get('prompt') as string;
        const urls = (formData.get('urls') as string || '').split(',').filter(Boolean);
        const fileContext = (formData.get('file_context') as string || '').trim();
        
        if (!prompt) {
            return new Response(JSON.stringify({ error: 'Missing prompt' }), { status: 400 });
        }

        const env = { ...import.meta.env, ...process.env };
        
        // Prioritized list of providers
        const providers: ProviderConfig[] = [
            { 
                name: 'Gemini', 
                apiKey: env.GEMINI_API_KEY || env.GOOGLE_API_KEY, 
                baseUrl: 'https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:streamGenerateContent',
                model: 'gemini-2.5-flash',
                type: 'gemini' 
            },
            {
                name: 'Groq',
                apiKey: env.GROQ_API_KEY,
                baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
                model: 'llama-3.3-70b-versatile',
                type: 'openai'
            },
            {
                name: 'OpenRouter',
                apiKey: env.OPENROUTER_API_KEY,
                baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
                model: 'google/gemini-2.0-flash-001',
                type: 'openai'
            },
            {
                name: 'OpenAI',
                apiKey: env.OPENAI_API_KEY,
                baseUrl: 'https://api.openai.com/v1/chat/completions',
                model: 'gpt-4o-mini',
                type: 'openai'
            }
        ];

        let activeProvider: ProviderConfig | null = null;
        let response: Response | null = null;
        let errors: string[] = [];

        const fileSection = fileContext
            ? `\n\n=== UPLOADED DOCUMENT CONTEXT ===\n${fileContext.slice(0, 80000)}\n=== END DOCUMENT CONTEXT ===`
            : '';

        const finalPrompt = `You are the Feynman Research Assistant. Analyze documents carefully and answer thoroughly.
                             Context Provided (URLs): ${urls.join(', ') || 'None'}.${fileSection}
                             \n\nUser Question: ${prompt}`;

        for (const provider of providers) {
            if (!provider.apiKey) continue;

            try {
                const headers: Record<string, string> = {
                    'Content-Type': 'application/json',
                };

                let body: any = {};

                if (provider.type === 'gemini') {
                    headers['Content-Type'] = 'application/json';
                    // Gemini URL includes key
                    const url = `${provider.baseUrl}?alt=sse&key=${provider.apiKey}`;
                    body = { contents: [{ parts: [{ text: finalPrompt }] }] };
                    
                    response = await fetch(url, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(body)
                    });
                } else if (provider.type === 'openai') {
                    headers['Authorization'] = `Bearer ${provider.apiKey}`;
                    body = {
                        model: provider.model,
                        messages: [{ role: 'user', content: finalPrompt }],
                        stream: true
                    };
                    
                    response = await fetch(provider.baseUrl, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify(body)
                    });
                }

                if (response && response.ok) {
                    activeProvider = provider;
                    console.log(`[Feynman] Using ${provider.name} engine.`);
                    break;
                } else if (response) {
                    const errText = await response.text();
                    errors.push(`${provider.name}: ${response.status} - ${errText.slice(0, 100)}`);
                }
            } catch (e: any) {
                errors.push(`${provider.name}: ${e.message}`);
            }
        }

        if (!response || !response.ok) {
            return new Response(JSON.stringify({ 
                error: 'All AI providers failed or are missing keys.', 
                details: errors 
            }), { status: 500 });
        }

        // Unified Stream Transformer
        const stream = new ReadableStream({
            async start(controller) {
                const reader = response!.body?.getReader();
                if (!reader) { controller.close(); return; }
                const decoder = new TextDecoder();
                
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    
                    const chunk = decoder.decode(value);
                    const lines = chunk.split('\n');
                    for (const line of lines) {
                        const trimmedLine = line.trim();
                        if (!trimmedLine || trimmedLine === 'data: [DONE]') continue;

                        if (trimmedLine.startsWith('data: ')) {
                            try {
                                const jsonStr = trimmedLine.slice(6);
                                const parsed = JSON.parse(jsonStr);
                                let content = '';

                                if (activeProvider?.type === 'gemini') {
                                    content = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
                                } else if (activeProvider?.type === 'openai') {
                                    content = parsed.choices?.[0]?.delta?.content || '';
                                }

                                if (content) {
                                    controller.enqueue(`data: ${JSON.stringify({ text: content, provider: activeProvider?.name })}\n\n`);
                                }
                            } catch (e) {
                                // Silent fail for partial JSON chunks
                            }
                        }
                    }
                }
                controller.close();
            }
        });

        return new Response(stream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });

    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}
