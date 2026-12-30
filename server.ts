import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

function getWhatsAppConfig() {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  return {
    configured: Boolean(accessToken && phoneNumberId),
    accessToken,
    phoneNumberId,
    apiVersion,
  };
}

function normalizePhoneDigits(rawPhone: string, countryCode: string): string | null {
  const digitsOnly = rawPhone.replace(/\D/g, '');
  const codeDigits = countryCode.replace(/\D/g, '') || '91';

  if (digitsOnly.length < 7 || digitsOnly.length > 15) {
    return null;
  }

  if (digitsOnly.length === 10) {
    return `${codeDigits}${digitsOnly}`;
  }

  if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    return `${codeDigits}${digitsOnly.slice(1)}`;
  }

  if (digitsOnly.startsWith(codeDigits) && digitsOnly.length >= codeDigits.length + 7) {
    return digitsOnly;
  }

  return digitsOnly;
}

async function createServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/whatsapp/status', (_req: Request, res: Response) => {
    const config = getWhatsAppConfig();
    res.json({
      configured: config.configured,
      apiVersion: config.apiVersion,
      mode: config.configured ? 'cloud_api' : 'direct_queue',
    });
  });

  app.post('/api/whatsapp/send', async (req: Request, res: Response) => {
    const config = getWhatsAppConfig();
    if (!config.configured) {
      res.status(503).json({
        ok: false,
        error: 'WHATSAPP_API_NOT_CONFIGURED',
        message: 'WhatsApp Cloud API credentials are not configured on the server.',
      });
      return;
    }

    const body = req.body as {
      to?: unknown;
      message?: unknown;
      countryCode?: unknown;
      templateName?: unknown;
      templateLang?: unknown;
      templateParams?: unknown;
    };

    const rawTo = typeof body.to === 'string' ? body.to : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const countryCode = typeof body.countryCode === 'string' ? body.countryCode : '+91';
    const templateName = typeof body.templateName === 'string' ? body.templateName.trim() : '';
    const templateLang = typeof body.templateLang === 'string' ? body.templateLang.trim() : 'mr';
    const templateParams = Array.isArray(body.templateParams)
      ? body.templateParams
          .map((item) => String(item ?? '').trim().slice(0, 1024))
          .slice(0, 20)
      : [];

    const recipient = normalizePhoneDigits(rawTo, countryCode);
    if (!recipient) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_PHONE',
        message: 'Invalid recipient phone number.',
      });
      return;
    }

    if (templateName) {
      if (!/^[a-z0-9_]{1,512}$/.test(templateName)) {
        res.status(400).json({
          ok: false,
          error: 'INVALID_TEMPLATE_NAME',
          message: 'Template name must use lowercase letters, numbers, and underscores only.',
        });
        return;
      }
      if (!/^[a-z]{2}(_[A-Z]{2})?$/.test(templateLang)) {
        res.status(400).json({
          ok: false,
          error: 'INVALID_TEMPLATE_LANG',
          message: 'Template language code must look like "mr", "en", or "en_US".',
        });
        return;
      }
    } else if (!message || message.length > 4096) {
      res.status(400).json({
        ok: false,
        error: 'INVALID_MESSAGE',
        message: 'Message text must be between 1 and 4096 characters.',
      });
      return;
    }

    try {
      const endpoint = `https://graph.facebook.com/${encodeURIComponent(config.apiVersion)}/${encodeURIComponent(config.phoneNumberId)}/messages`;
      const metaPayload = templateName
        ? {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipient,
            type: 'template',
            template: {
              name: templateName,
              language: {
                code: templateLang,
              },
              ...(templateParams.length > 0
                ? {
                    components: [
                      {
                        type: 'body',
                        parameters: templateParams.map((text) => ({
                          type: 'text',
                          text: text || '-',
                        })),
                      },
                    ],
                  }
                : {}),
            },
          }
        : {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: recipient,
            type: 'text',
            text: {
              preview_url: false,
              body: message,
            },
          };

      const apiResponse = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metaPayload),
      });

      const payload = (await apiResponse.json()) as {
        messages?: Array<{id?: string}>;
        error?: {message?: string; code?: number};
      };

      if (!apiResponse.ok) {
        res.status(apiResponse.status).json({
          ok: false,
          error: 'META_API_ERROR',
          message: payload.error?.message || 'WhatsApp API rejected the message.',
        });
        return;
      }

      res.json({
        ok: true,
        messageId: payload.messages?.[0]?.id || '',
        recipient,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'NETWORK_ERROR',
        message: 'Unable to reach WhatsApp Cloud API from server.',
      });
    }
  });

  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`SandeshSetu server listening on http://${HOST}:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
