const jsonHeaders = {
  'content-type': 'application/json',
  'cache-control': 'no-store',
};

const corsHeaders = {
  ...jsonHeaders,
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

function response(statusCode, body) {
  return {
    statusCode,
    headers: corsHeaders,
    body: JSON.stringify(body),
  };
}

function normalizeMessages(body) {
  const input = Array.isArray(body?.messages)
    ? body.messages
    : [{ role: 'user', content: body?.message ?? '' }];

  return input
    .slice(-10)
    .map((item) => ({
      role: item.role === 'assistant' ? 'assistant' : 'user',
      content: String(item.content ?? '').slice(0, 4000).trim(),
    }))
    .filter((item) => item.content.length > 0);
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return response(405, { error: 'POST 요청만 지원합니다.' });
  }

  const apiKey = process.env.OPENAI_API_KEY || process.env.OPEN_AI_API_KEY;

  if (!apiKey) {
    return response(500, {
      error:
        'Netlify 환경 변수 OPENAI_API_KEY가 없습니다. 기존 OPEN_AI_API_KEY도 임시로 지원합니다.',
    });
  }

  let body;

  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return response(400, { error: '요청 JSON을 읽을 수 없습니다.' });
  }

  const messages = normalizeMessages(body);

  if (messages.length === 0) {
    return response(400, { error: '메시지를 입력해 주세요.' });
  }

  try {
    const openAiResponse = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        input: [
          {
            role: 'system',
            content:
              'You are a concise Korean assistant embedded in a Netlify Functions Vue demo.',
          },
          ...messages,
        ],
      }),
    });

    const data = await openAiResponse.json();

    if (!openAiResponse.ok) {
      return response(openAiResponse.status, {
        error: data?.error?.message || 'OpenAI 요청에 실패했습니다.',
      });
    }

    const text =
      data.output_text ||
      data.output
        ?.flatMap((item) => item.content || [])
        .map((content) => content.text)
        .filter(Boolean)
        .join('\n')
        .trim();

    return response(200, {
      reply: text || '응답을 생성하지 못했습니다.',
      model: data.model,
    });
  } catch (error) {
    return response(502, {
      error: 'LLM 함수 호출 중 네트워크 오류가 발생했습니다.',
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}
