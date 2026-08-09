// ============================================================
// RATE LIMITING - Protección contra ataques de fuerza bruta
// ============================================================

import rateLimit from 'express-rate-limit';

// Límite general para todas las rutas
export const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 100, // Máximo 100 peticiones por IP
    message: {
        error: 'Demasiadas peticiones. Por favor, espera 15 minutos.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Límite más estricto para rutas sensibles
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutos
    max: 5, // Máximo 5 intentos
    message: {
        error: 'Demasiados intentos. Por favor, espera 15 minutos.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});

// Límite para creación de reservas
export const reservaLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hora
    max: 10, // Máximo 10 reservas por hora
    message: {
        error: 'Has alcanzado el límite de reservas por hora.'
    },
    standardHeaders: true,
    legacyHeaders: false,
});