// ============================================================
// SERVIDOR PRINCIPAL
// ============================================================

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { initDB } from './database/database';
import apiRoutes from './routes';
import { limiter } from './middleware/rateLimit';
import { logger } from './middleware/logger';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ============================================================
// SEGURIDAD
// ============================================================

// Oculta información del servidor
app.disable('x-powered-by');

// Configuración de CORS
const corsOptions = {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
};

app.use(cors(corsOptions));

// Headers de seguridad
app.use(helmet());

// Rate limiting
app.use(limiter);

// ============================================================
// PARSERS
// ============================================================

app.use(express.json({ limit: '1mb' }));

// ============================================================
// LOGGING
// ============================================================

app.use(logger);

// ============================================================
// RUTAS
// ============================================================

app.use('/api', apiRoutes);

app.get('/', (req: Request, res: Response) => {
    res.json({
        message: 'API de cafetería Donde Lucy',
        version: '1.0.0',
        status: '🟢 En funcionamiento'
    });
});

// ============================================================
// MANEJO DE ERRORES
// ============================================================

app.use((req: Request, res: Response) => {
    res.status(404).json({
        error: 'Ruta no encontrada',
        path: req.path,
        method: req.method
    });
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    console.error('❌ Error global:', err);
    res.status(500).json({
        error: 'Error interno del servidor',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// ============================================================
// INICIAR SERVIDOR
// ============================================================

const startServer = async () => {
    try {
        await initDB();
        console.log('✅ Base de datos conectada');

        app.listen(PORT, () => {
            console.log(`\n🚀 Servidor corriendo en http://localhost:${PORT}`);
            console.log('\n📋 ENDPOINTS DISPONIBLES:');
            console.log(`   📋 Categorías: http://localhost:${PORT}/api/categorias`);
            console.log(`   📦 Productos: http://localhost:${PORT}/api/productos`);
            console.log(`   🪑 Mesas: http://localhost:${PORT}/api/mesas`);
            console.log(`   📅 Reservas Mesas: http://localhost:${PORT}/api/reservas`);
            console.log(`   🎂 Reservas Productos: http://localhost:${PORT}/api/reservas-productos`);
            console.log(`   💚 Health: http://localhost:${PORT}/api/health\n`);
        });
    } catch (error) {
        console.error('❌ Error al iniciar el servidor:', error);
        process.exit(1);
    }
};

startServer();