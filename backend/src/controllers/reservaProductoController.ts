import { Request, Response } from 'express';
import { openDB } from '../database/database';

// ============================================================
// CONSTANTES
// ============================================================
const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'preparando', 'listo', 'entregado', 'cancelado'];
const MAX_CANTIDAD = 10;

const ERROR_MESSAGES = {
    RESERVA_NOT_FOUND: 'Reserva no encontrada',
    INVALID_ID: 'El id de la reserva es inválido',
    USER_REQUIRED: 'El usuario_id es obligatorio y debe ser válido',
    PRODUCT_REQUIRED: 'El producto_id es obligatorio y debe ser válido',
    CANTIDAD_REQUIRED: 'La cantidad debe ser un número entero mayor a 0',
    FECHA_REQUIRED: 'La fecha_retiro es obligatoria',
    PRODUCT_NOT_FOUND: 'Producto no encontrado',
    PRODUCT_INACTIVE: 'El producto está desactivado',
    STOCK_INSUFFICIENT: 'Stock insuficiente',
    MAX_CANTIDAD_EXCEEDED: `La cantidad máxima por reserva es ${MAX_CANTIDAD}`,
    PAST_DATE: 'La fecha de retiro no puede ser en el pasado',
    DUPLICATE_RESERVA: 'Ya tienes una reserva de este producto para esa fecha',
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
export const getReservasProductos = async (req: Request, res: Response) => {
    const db = await openDB();

    try {
        const reservas = await db.all(`
            SELECT r.*, u.nombre as usuario_nombre, p.nombre as producto_nombre
            FROM reservas_productos r
            LEFT JOIN usuarios u ON r.usuario_id = u.id
            LEFT JOIN productos p ON r.producto_id = p.id
            ORDER BY r.fecha_retiro DESC
        `);
        res.json(reservas);
    } catch (error) {
        console.error('Error en getReservasProductos:', error);
        res.status(500).json({ error: 'Error al obtener reservas de productos' });
    } finally {
        await db.close();
    }
};

export const createReservaProducto = async (req: Request, res: Response) => {
    const db = await openDB();

    try {
        const usuarioId = Number(req.body?.usuario_id);
        const productoId = Number(req.body?.producto_id);
        const cantidad = Number(req.body?.cantidad);
        const fechaRetiro = normalizeText(req.body?.fecha_retiro);
        const mensajePersonalizado = normalizeText(req.body?.mensaje_personalizado);

        // 1. Validar usuario
        if (!isValidId(usuarioId)) {
            return res.status(400).json({ error: ERROR_MESSAGES.USER_REQUIRED });
        }

        // 2. Validar producto
        if (!isValidId(productoId)) {
            return res.status(400).json({ error: ERROR_MESSAGES.PRODUCT_REQUIRED });
        }

        // 3. Validar cantidad
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
            return res.status(400).json({ error: ERROR_MESSAGES.CANTIDAD_REQUIRED });
        }

        if (cantidad > MAX_CANTIDAD) {
            return res.status(400).json({ error: ERROR_MESSAGES.MAX_CANTIDAD_EXCEEDED });
        }

        // 4. Validar fecha
        if (!fechaRetiro) {
            return res.status(400).json({ error: ERROR_MESSAGES.FECHA_REQUIRED });
        }

        const hoy = new Date().toISOString().split('T')[0];
        if (fechaRetiro < hoy) {
            return res.status(400).json({ error: ERROR_MESSAGES.PAST_DATE });
        }

        // 5. Verificar que el usuario existe
        const usuario = await db.get('SELECT id FROM usuarios WHERE id = ?', [usuarioId]);
        if (!usuario) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        // 6. Verificar producto y stock
        const producto = await db.get(
            'SELECT id, nombre, precio, stock, is_active FROM productos WHERE id = ?',
            [productoId]
        );

        if (!producto) {
            return res.status(404).json({ error: ERROR_MESSAGES.PRODUCT_NOT_FOUND });
        }

        if (producto.is_active === 0 || producto.is_active === false) {
            return res.status(400).json({ error: ERROR_MESSAGES.PRODUCT_INACTIVE });
        }

        if (producto.stock < cantidad) {
            return res.status(400).json({
                error: `${ERROR_MESSAGES.STOCK_INSUFFICIENT}. Disponible: ${producto.stock}`
            });
        }

        // 7. Prevenir duplicados
        const existe = await db.get(
            `SELECT id FROM reservas_productos 
             WHERE usuario_id = ? AND producto_id = ? AND fecha_retiro = ? 
             AND estado IN ('pendiente', 'confirmada')`,
            [usuarioId, productoId, fechaRetiro]
        );

        if (existe) {
            return res.status(409).json({ error: ERROR_MESSAGES.DUPLICATE_RESERVA });
        }

        // 8. Crear la reserva
        const result = await db.run(
            `INSERT INTO reservas_productos (
                usuario_id,
                producto_id,
                cantidad,
                fecha_retiro,
                mensaje_personalizado,
                producto_nombre,
                precio_reservado,
                estado
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [usuarioId, productoId, cantidad, fechaRetiro, mensajePersonalizado, producto.nombre, producto.precio, 'pendiente']
        );

        // 9. Reducir stock
        await db.run(
            'UPDATE productos SET stock = stock - ? WHERE id = ?',
            [cantidad, productoId]
        );

        // 10. Obtener reserva creada
        const nuevaReserva = await db.get(`
            SELECT r.*, u.nombre as usuario_nombre, p.nombre as producto_nombre
            FROM reservas_productos r
            LEFT JOIN usuarios u ON r.usuario_id = u.id
            LEFT JOIN productos p ON r.producto_id = p.id
            WHERE r.id = ?
        `, [result.lastID]);

        console.log(`✅ Reserva de producto creada: ${producto.nombre} x${cantidad} (ID: ${result.lastID})`);
        console.log(`📦 Stock actualizado: ${producto.nombre} → ${producto.stock - cantidad}`);

        res.status(201).json({
            message: '✅ Reserva creada exitosamente',
            reserva: nuevaReserva
        });
    } catch (error) {
        console.error('Error en createReservaProducto:', error);
        res.status(500).json({ error: 'Error al crear reserva de producto' });
    } finally {
        await db.close();
    }
};

export const updateReservaProductoEstado = async (req: Request, res: Response) => {
    const db = await openDB();

    try {
        const { id } = req.params;
        const { estado } = req.body;

        if (!isValidId(Number(id))) {
            return res.status(400).json({ error: 'El id de la reserva es inválido' });
        }

        if (!ESTADOS_VALIDOS.includes(estado)) {
            return res.status(400).json({
                error: `${ERROR_MESSAGES.INVALID_STATUS}. Válidos: ${ESTADOS_VALIDOS.join(', ')}`
            });
        }

        // Verificar que la reserva existe
        const existe = await db.get('SELECT id FROM reservas_productos WHERE id = ?', [id]);
        if (!existe) {
            return res.status(404).json({ error: 'Reserva no encontrada' });
        }

        await db.run(
            'UPDATE reservas_productos SET estado = ? WHERE id = ?',
            [estado, id]
        );

        const reserva = await db.get(`
            SELECT r.*, u.nombre as usuario_nombre, p.nombre as producto_nombre
            FROM reservas_productos r
            LEFT JOIN usuarios u ON r.usuario_id = u.id
            LEFT JOIN productos p ON r.producto_id = p.id
            WHERE r.id = ?
        `, [id]);

        console.log(`✅ Reserva de producto actualizada a "${estado}": ID ${id}`);
        res.json({
            message: `✅ Reserva actualizada a "${estado}"`,
            reserva
        });
    } catch (error) {
        console.error('Error en updateReservaProductoEstado:', error);
        res.status(500).json({ error: 'Error al actualizar reserva' });
    } finally {
        await db.close();
    }
};

export const deleteReservaProducto = async (req: Request, res: Response) => {
    const db = await openDB();

    try {
        const { id } = req.params;

        if (!isValidId(Number(id))) {
            return res.status(400).json({ error: 'El id de la reserva es inválido' });
        }

        // Verificar que la reserva existe
        const existe = await db.get('SELECT id FROM reservas_productos WHERE id = ?', [id]);
        if (!existe) {
            return res.status(404).json({ error: 'Reserva no encontrada' });
        }

        await db.run('DELETE FROM reservas_productos WHERE id = ?', [id]);
        console.log(`🗑️ Reserva de producto eliminada: ID ${id}`);
        res.json({ message: '✅ Reserva eliminada correctamente' });
    } catch (error) {
        console.error('Error en deleteReservaProducto:', error);
        res.status(500).json({ error: 'Error al eliminar reserva' });
    } finally {
        await db.close();
    }
};