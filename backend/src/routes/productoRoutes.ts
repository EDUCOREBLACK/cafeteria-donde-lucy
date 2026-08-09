// ============================================================
// RUTAS DE PRODUCTOS
// ============================================================

import { Router } from 'express';
import { 
    getProductos, 
    createProducto, 
    updateProducto, 
    deleteProducto 
} from '../controllers/productoController';

const router = Router();

// 📋 Listar todos los productos
router.get('/', getProductos);

// ➕ Crear un nuevo producto
router.post('/', createProducto);

// ✏️ Actualizar un producto
router.put('/:id', updateProducto);

// 🗑️ Eliminar un producto
router.delete('/:id', deleteProducto);

export default router;