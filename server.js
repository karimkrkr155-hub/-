import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3001);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: '32kb' }));

app.post('/api/chat', async (request, response) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return response.status(503).json({
      error: 'OPENAI_API_KEY غير مُعدّ. أضف المفتاح إلى متغيرات بيئة السيرفر.',
    });
  }

  const message = typeof request.body?.message === 'string'
    ? request.body.message.trim()
    : '';

  if (!message) {
    return response.status(400).json({ error: 'الرسالة مطلوبـة.' });
  }

  if (message.length > 4000) {
    return response.status(400).json({ error: 'الرسالة طويلة جدًا.' });
  }

  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content:
              'أنت مساعد عربي لتطبيق إدارة الراوتر والحصص والأجهزة. ' +
              'أجب باختصار وبوضوح، ولا تنفذ أي إجراء في النظام أو تتصرف كأنك فعلته.',
          },
          { role: 'user', content: message },
        ],
      }),
    });

    const result = await upstream.json();
    if (!upstream.ok) {
      return response.status(502).json({
        error: result?.error?.message || 'تعذّر الاتصال بخدمة OpenAI.',
      });
    }

    const reply = result?.choices?.[0]?.message?.content;
    if (!reply) {
      return response.status(502).json({ error: 'لم تُرجع OpenAI ردًا صالحًا.' });
    }

    return response.json({ reply });
  } catch (error) {
    console.error('OpenAI chat request failed:', error);
    return response.status(502).json({ error: 'تعذّر الاتصال بخدمة OpenAI.' });
  }
});

const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));
app.get('*', (_request, response) => {
  response.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Router Control + ChatGPT server running on port ${port}`);
});
