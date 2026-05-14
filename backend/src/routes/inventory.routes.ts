import { Router } from 'express';
import { prisma } from '../config/db';

const router = Router();

// Get all inventory
router.get('/', async (req, res) => {
  try {
    const inventory = await prisma.inventory.findMany({
      include: { product: { include: { category: true } }, shelf: true },
    });
    const mapped = inventory.map((item) => ({
      id: item.id,
      sku: item.product.sku,
      name: item.product.name,
      category: item.product.category.name,
      stock: item.stock,
      capacity: item.shelf.capacity,
      price: item.product.price,
      status: item.status,
      shelf: item.shelf,
      product: item.product,
      storeId: item.storeId,
      updatedAt: item.updatedAt,
    }));

    res.json({ success: true, data: mapped });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
