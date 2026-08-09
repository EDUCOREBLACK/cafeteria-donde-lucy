// ============================================================
// RUTAS DE RESERVAS DE PRODUCTOS
// ============================================================

import { Router } from 'express';
import {
    getReservasProductos,
    createReservaProducto,
    updateReservaProductoEstado,
    deleteReservaProducto
} from '../controllers/reservaProductoController';

const router = Router();

// 📋 Listar todas las reservas de productos
router.get('/', getReservasProductos);

// ➕ Crear una nueva reserva de producto
router.post('/', createReservaProducto);

// ✏️ Actualizar estado de una reserva
router.put('/:id', updateReservaProductoEstado);

// 🗑️ Eliminar una reserva
router.delete('/:id', deleteReservaProducto);

export default router;