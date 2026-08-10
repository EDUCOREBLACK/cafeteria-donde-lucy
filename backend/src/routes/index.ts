// ============================================================
// AGRUPADOR DE RUTAS
// ============================================================

import { Router } from 'express';
import categoriaRoutes from './categoriaRoutes';
import productoRoutes from './productoRoutes';
import mesaRoutes from './mesaRoutes';
import reservaRoutes from './reservaRoutes';
import reservaProductoRoutes from './reservaProductoRoutes';
import mantenedorRoutes from './mantenedorRoutes';

const router = Router();

// ============================================================
// HEALTH CHECK
// ============================================================
router.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: '🚀 Servidor funcionando',
        timestamp: new Date().toISOString(),
        endpoints: {
            categorias: '/api/categorias',
            productos: '/api/productos',
            mesas: '/api/mesas',
            reservas: '/api/reservas',
            reservasProductos: '/api/reservas-productos'
        }
    });
});

// ============================================================
// RUTAS DE LA API
// ============================================================
router.use('/categorias', categoriaRoutes);
router.use('/productos', productoRoutes);
router.use('/mesas', mesaRoutes);
router.use('/reservas', reservaRoutes);
router.use('/reservas-productos', reservaProductoRoutes);
router.use('/mantenedor', mantenedorRoutes);

export default router;