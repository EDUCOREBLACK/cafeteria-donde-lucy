// ============================================================
// RUTAS DE RESERVAS DE MESAS
// ============================================================

import { Router } from 'express';
import { 
    getReservas, 
    createReserva, 
    updateReservaEstado 
} from '../controllers/reservaController';

const router = Router();

// 📋 Listar todas las reservas de mesas
router.get('/', getReservas);

// ➕ Crear una nueva reserva de mesa
router.post('/', createReserva);

// ✏️ Actualizar estado de una reserva
router.put('/:id', updateReservaEstado);

export default router;