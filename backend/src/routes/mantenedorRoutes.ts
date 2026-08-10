import { Router } from 'express';
import {
  getSiteConfig,
  updateSiteConfig,
  getResenasAdmin,
  createResenaAdmin,
  updateResenaAdmin,
  deleteResenaAdmin,
  getSiteImages,
  createSiteImage,
} from '../controllers/mantenedorController';

const router = Router();

router.get('/config', getSiteConfig);
router.put('/config', updateSiteConfig);

router.get('/resenas', getResenasAdmin);
router.post('/resenas', createResenaAdmin);
router.put('/resenas/:id', updateResenaAdmin);
router.delete('/resenas/:id', deleteResenaAdmin);

router.get('/imagenes', getSiteImages);
router.post('/imagenes', createSiteImage);

export default router;
