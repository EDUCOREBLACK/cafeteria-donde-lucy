// ============================================================
// RUTAS DE CATEGORÍAS
// ============================================================

import { Router } from 'express';
import { 
    getCategorias, 
    createCategoria, 
    updateCategoria, 
    deleteCategoria 
} from '../controllers/categoriaController';

const router = Router();

// 📋 Listar todas las categorías
router.get('/', getCategorias);

// ➕ Crear una nueva categoría
router.post('/', createCategoria);

// ✏️ Actualizar una categoría
router.put('/:id', updateCategoria);

// 🗑️ Eliminar una categoría
router.delete('/:id', deleteCategoria);

export default router;