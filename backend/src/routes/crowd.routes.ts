import { Router } from 'express';
import { prisma } from '../config/db';
import { aiGateway } from '../services/aiGateway.service';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const crowdStats = await prisma.crowdAnalytics.findMany({
      orderBy: { timestamp: 'desc' },
      take: 50
    });

    if (crowdStats.length > 0) {
      const mapped = crowdStats.map((zone, index) => {
        const previous = crowdStats[index + 1];
        const prediction = Math.min(100, Math.round(zone.density + (zone.density > 70 ? 5 : 8)));
        const trend =
          previous && zone.density > previous.density ? 'increasing' :
          previous && zone.density < previous.density ? 'decreasing' :
          'stable';

        return {
          id: zone.id,
          zone: zone.zone,
          density: zone.density,
          prediction,
          trend,
          timestamp: zone.timestamp,
        };
      });

      return res.json({ success: true, data: mapped });
    }

    const aiCrowd = await aiGateway.crowdAnalysis();
    res.json({
      success: true,
      data: aiCrowd.zones.map((zone, index) => ({
        id: `ai-zone-${index + 1}`,
        ...zone,
        timestamp: new Date().toISOString(),
      })),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
