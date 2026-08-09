// ============================================================
// LOGGING - Registro de peticiones
// ============================================================

import { Request, Response, NextFunction } from 'express';

export const logger = (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    
    // Capturar la respuesta
    res.on('finish', () => {
        const duration = Date.now() - start;
        const status = res.statusCode;
        const method = req.method;
        const path = req.path;
        const ip = req.ip || req.socket.remoteAddress || 'unknown';
        
        // Color según estado
        const statusColor = status >= 500 ? '\x1b[31m' : // Rojo
                           status >= 400 ? '\x1b[33m' : // Amarillo
                           status >= 300 ? '\x1b[36m' : // Cian
                           '\x1b[32m'; // Verde
        
        console.log(
            `[${new Date().toISOString()}] ${statusColor}${status}\x1b[0m ${method} ${path} - ${duration}ms - ${ip}`
        );
    });
    
    next();
};