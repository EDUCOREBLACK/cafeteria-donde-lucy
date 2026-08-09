import { Request, Response } from 'express';
import { openDB } from '../database/database';

// ============================================================
// CONSTANTES
// ============================================================
const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'cancelada', 'completada'];
const ERROR_MESSAGES = {
    RESERVA_NOT_FOUND: 'Reserva no encontrada',
    INVALID_ID: 'El id de la reserva es inválido',
    USER_REQUIRED: 'Usuario y mesa son obligatorios',
    DATE_REQUIRED: 'Fecha y hora son obligatorias',
    INVALID_PEOPLE: 'La cantidad de personas debe ser válida',
    CONFLICT: 'La mesa ya tiene una reserva para ese horario',
    MESA_NOT_FOUND: 'Mesa no encontrada',
    MESA_INACTIVE: 'La mesa no está disponible',
    USER_NOT_FOUND: 'Usuario no encontrado',
    PAST_DATE: 'La fecha de reserva no puede ser en el pasado',
    INVALID_HOUR: 'La hora debe estar entre 08:00 y 22:00',
    INVALID_STATUS: 'Estado inválido'
};

// ============================================================
// UTILIDADES
// ============================================================
const normalizeText = (value: unknown): string => {
    return typeof value === 'string' ? value.trim() : '';
};

const isValidId = (id: number): boolean => {
    return Number.isInteger(id) && id > 0;
};

// ============================================================
// CONTROLADORES
// ============================================================
export const getReservas = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const reservas = await db.all(`
            SELECT r.*, u.nombre as usuario_nombre, m.numero as mesa_numero
            FROM reservas_mesas r
            LEFT JOIN usuarios u ON r.usuario_id = u.id
            LEFT JOIN mesas m ON r.mesa_id = m.id
            ORDER BY r.fecha DESC, r.hora DESC
        `);
        res.json(reservas);
    } catch (error) {
        console.error('Error en getReservas:', error);
        res.status(500).json({ error: 'Error al obtener reservas' });
    } finally {
        await db.close();
    }
};

export const createReserva = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const usuarioId = Number(req.body?.usuario_id);
        const mesaId = Number(req.body?.mesa_id);
        const fecha = normalizeText(req.body?.fecha);
        const hora = normalizeText(req.body?.hora);
        const personas = Number(req.body?.personas ?? 2);
        const notas = normalizeText(req.body?.notas);

        // 1. Validar IDs
        if (!isValidId(usuarioId) || !isValidId(mesaId)) {
            return res.status(400).json({ error: ERROR_MESSAGES.USER_REQUIRED });
        }

        // 2. Validar fecha y hora
        if (!fecha || !hora) {
            return res.status(400).json({ error: ERROR_MESSAGES.DATE_REQUIRED });
        }

        // 3. Validar personas
        if (!Number.isInteger(personas) || personas <= 0 || personas > 20) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_PEOPLE });
        }

        // 4. Verificar que la fecha no sea en el pasado
        const hoy = new Date().toISOString().split('T')[0];
        if (fecha < hoy) {
            return res.status(400).json({ error: ERROR_MESSAGES.PAST_DATE });
        }

        // 5. Verificar hora dentro del horario
        const horaNum = parseInt(hora.split(':')[0]);
        if (horaNum < 8 || horaNum > 22) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_HOUR });
        }

        // 6. Verificar que la mesa existe y está activa
        const mesa = await db.get('SELECT id, is_active FROM mesas WHERE id = ?', [mesaId]);
        if (!mesa) {
            return res.status(404).json({ error: ERROR_MESSAGES.MESA_NOT_FOUND });
        }
        if (!mesa.is_active) {
            return res.status(400).json({ error: ERROR_MESSAGES.MESA_INACTIVE });
        }

        // 7. Verificar que el usuario existe
        const usuario = await db.get('SELECT id FROM usuarios WHERE id = ?', [usuarioId]);
        if (!usuario) {
            return res.status(404).json({ error: ERROR_MESSAGES.USER_NOT_FOUND });
        }

        // 8. Verificar conflicto de horario
        const existe = await db.get(
            `SELECT id FROM reservas_mesas 
             WHERE mesa_id = ? AND fecha = ? AND hora = ? 
             AND estado IN ('pendiente', 'confirmada')`,
            [mesaId, fecha, hora]
        );

        if (existe) {
            return res.status(409).json({ error: ERROR_MESSAGES.CONFLICT });
        }

        // 9. Crear la reserva
        const result = await db.run(
            `INSERT INTO reservas_mesas (usuario_id, mesa_id, fecha, hora, personas, notas) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [usuarioId, mesaId, fecha, hora, personas, notas || '']
        );
        const nueva = await db.get('SELECT * FROM reservas_mesas WHERE id = ?', [result.lastID]);
        
        console.log(`✅ Reserva creada: Mesa ${mesaId} - ${fecha} ${hora} (ID: ${result.lastID})`);
        res.status(201).json(nueva);
    } catch (error) {
        console.error('Error en createReserva:', error);
        res.status(500).json({ error: 'Error al crear reserva' });
    } finally {
        await db.close();
    }
};

export const updateReservaEstado = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);
        const estado = normalizeText(req.body?.estado).toLowerCase();

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        if (!ESTADOS_VALIDOS.includes(estado)) {
            return res.status(400).json({ 
                error: `${ERROR_MESSAGES.INVALID_STATUS}. Válidos: ${ESTADOS_VALIDOS.join(', ')}` 
            });
        }

        // Verificar que la reserva existe
        const existe = await db.get('SELECT id FROM reservas_mesas WHERE id = ?', [id]);
        if (!existe) {
            return res.status(404).json({ error: ERROR_MESSAGES.RESERVA_NOT_FOUND });
        }

        await db.run('UPDATE reservas_mesas SET estado = ? WHERE id = ?', [estado, id]);
        const actualizada = await db.get('SELECT * FROM reservas_mesas WHERE id = ?', [id]);

        console.log(`✅ Reserva actualizada a "${estado}": ID ${id}`);
        res.json(actualizada);
    } catch (error) {
        console.error('Error en updateReservaEstado:', error);
        res.status(500).json({ error: 'Error al actualizar reserva' });
    } finally {
        await db.close();
    }
};