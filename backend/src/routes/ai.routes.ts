import { Router } from 'express';
import { prisma } from '../config/db';
import { aiGateway } from '../services/aiGateway.service';

const router = Router();

router.get('/health', async (req, res) => {
  try {
    const health = await aiGateway.health();
    res.json({ success: true, data: health });
  } catch (error: any) {
    res.status(502).json({ success: false, error: `AI gateway health check failed: ${error.message}` });
  }
});

router.get('/', async (req, res) => {
  try {
    const predictions = await prisma.aiPrediction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    res.json({ success: true, data: predictions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/demand-forecast', async (req, res) => {
  try {
    const { category, current_stock, currentStock } = req.body as {
      category?: string;
      current_stock?: number;
      currentStock?: number;
    };

    if (!category) {
      return res.status(400).json({ success: false, error: 'Category is required' });
    }

    const stock = Number(current_stock ?? currentStock ?? 0);
    const forecast = await aiGateway.demandForecast({ category, current_stock: stock });

    const saved = await prisma.aiPrediction.create({
      data: {
        modelType: 'demand_forecast',
        input: { category, current_stock: stock },
        output: forecast,
        confidence: forecast.confidence,
      },
    });

    res.json({ success: true, data: { ...forecast, id: saved.id } });
  } catch (error: any) {
    res.status(502).json({ success: false, error: `Demand forecast failed: ${error.message}` });
  }
});

router.post('/shelf-detection', async (req, res) => {
  try {
    const { image_url, imageUrl, aisle, current_stock, currentStock, capacity } = req.body as {
      image_url?: string;
      imageUrl?: string;
      aisle?: string;
      current_stock?: number;
      currentStock?: number;
      capacity?: number;
    };

    const detection = await aiGateway.shelfDetection({
      image_url: image_url || imageUrl,
      aisle,
      current_stock: current_stock ?? currentStock,
      capacity,
    });

    const saved = await prisma.aiPrediction.create({
      data: {
        modelType: 'shelf_detection',
        input: { image_url: image_url || imageUrl, aisle, current_stock: current_stock ?? currentStock, capacity },
        output: detection,
        confidence: detection.status === 'optimal' ? 94 : 88,
      },
    });

    res.json({ success: true, data: { ...detection, id: saved.id } });
  } catch (error: any) {
    res.status(502).json({ success: false, error: `Shelf detection failed: ${error.message}` });
  }
});

export default router;
