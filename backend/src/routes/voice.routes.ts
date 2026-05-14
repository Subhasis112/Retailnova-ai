import { Router } from 'express';
import { prisma } from '../config/db';
import { aiGateway } from '../services/aiGateway.service';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const voices = await prisma.voiceQuery.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    res.json({ success: true, data: voices });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { text, query, language } = req.body as { text?: string; query?: string; language?: string };
    const prompt = (text || query || '').trim();

    if (!prompt) {
      return res.status(400).json({ success: false, error: 'Voice query text is required' });
    }

    const aiResult = await aiGateway.voiceAssistant({ text: prompt, language: language || 'en' });

    const saved = await prisma.voiceQuery.create({
      data: {
        query: prompt,
        intent: aiResult.intent,
        response: aiResult.response,
        language: aiResult.language || language || 'en',
      },
    });

    res.json({
      success: true,
      data: {
        ...aiResult,
        id: saved.id,
        text: aiResult.response,
      },
    });
  } catch (error: any) {
    res.status(502).json({
      success: false,
      error: `AI voice assistant unavailable: ${error.message}`,
    });
  }
});

export default router;
