// ============================================================
// RUTAS DE MESAS
// ============================================================

import { Router } from 'express';
import { 
    getMesas, 
    createMesa, 
    updateMesa, 
    deleteMesa 
} from '../controllers/mesaController';

const router = Router();

// 📋 Listar todas las mesas
router.get('/', getMesas);

// ➕ Crear una nueva mesa
router.post('/', createMesa);

// ✏️ Actualizar una mesa
router.put('/:id', updateMesa);

// 🗑️ Eliminar una mesa
router.delete('/:id', deleteMesa);

export default router;