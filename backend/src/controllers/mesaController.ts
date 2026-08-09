import { Request, Response } from 'express';
import { openDB } from '../database/database';

// ============================================================
// CONSTANTES
// ============================================================
const ERROR_MESSAGES = {
    MESA_NOT_FOUND: 'Mesa no encontrada',
    INVALID_ID: 'El id de la mesa es inválido',
    NUMBER_REQUIRED: 'Número y capacidad válida son obligatorios',
    NUMBER_IN_USE: 'El número de mesa ya existe',
    CAPACITY_INVALID: 'La capacidad debe ser un número positivo'
};

const UBICACIONES_VALIDAS = ['Terraza', 'Interior', 'VIP', 'Barra'];

// ============================================================
// UTILIDADES
// ============================================================
const normalizeText = (value: unknown): string => {
    return typeof value === 'string' ? value.trim() : '';
};

const isValidId = (id: number): boolean => {
    return Number.isInteger(id) && id > 0;
};

const isValidCapacidad = (capacidad: number): boolean => {
    return Number.isInteger(capacidad) && capacidad > 0;
};

// ============================================================
// CONTROLADORES
// ============================================================
export const getMesas = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const mesas = await db.all('SELECT * FROM mesas ORDER BY numero');
        res.json(mesas);
    } catch (error) {
        console.error('Error en getMesas:', error);
        res.status(500).json({ error: 'Error al obtener mesas' });
    } finally {
        await db.close();
    }
};

export const createMesa = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const numero = normalizeText(req.body?.numero);
        const capacidad = Number(req.body?.capacidad);
        const ubicacion = normalizeText(req.body?.ubicacion);

        // Validar datos
        if (!numero || !isValidCapacidad(capacidad)) {
            return res.status(400).json({ error: ERROR_MESSAGES.NUMBER_REQUIRED });
        }

        // Validar ubicación si se proporciona
        if (ubicacion && !UBICACIONES_VALIDAS.includes(ubicacion)) {
            return res.status(400).json({ 
                error: `Ubicación inválida. Válidas: ${UBICACIONES_VALIDAS.join(', ')}` 
            });
        }

        // Verificar duplicado
        const existe = await db.get('SELECT id FROM mesas WHERE numero = ?', [numero]);
        if (existe) {
            return res.status(400).json({ error: ERROR_MESSAGES.NUMBER_IN_USE });
        }

        const result = await db.run(
            'INSERT INTO mesas (numero, capacidad, ubicacion) VALUES (?, ?, ?)',
            [numero, capacidad, ubicacion || '']
        );
        const nueva = await db.get('SELECT * FROM mesas WHERE id = ?', [result.lastID]);
        
        console.log(`✅ Mesa creada: ${numero} (ID: ${result.lastID})`);
        res.status(201).json(nueva);
    } catch (error) {
        console.error('Error en createMesa:', error);
        res.status(500).json({ error: 'Error al crear mesa' });
    } finally {
        await db.close();
    }
};

export const updateMesa = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);
        const numero = normalizeText(req.body?.numero);
        const capacidad = Number(req.body?.capacidad);
        const ubicacion = normalizeText(req.body?.ubicacion);
        const isActive = req.body?.is_active;

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        if (!numero || !isValidCapacidad(capacidad)) {
            return res.status(400).json({ error: ERROR_MESSAGES.NUMBER_REQUIRED });
        }

        // Verificar que la mesa existe
        const existe = await db.get('SELECT id FROM mesas WHERE id = ?', [id]);
        if (!existe) {
            return res.status(404).json({ error: ERROR_MESSAGES.MESA_NOT_FOUND });
        }

        // Verificar duplicado (si cambia el número)
        if (numero) {
            const duplicado = await db.get('SELECT id FROM mesas WHERE numero = ? AND id != ?', [numero, id]);
            if (duplicado) {
                return res.status(400).json({ error: ERROR_MESSAGES.NUMBER_IN_USE });
            }
        }

        const result = await db.run(
            'UPDATE mesas SET numero = ?, capacidad = ?, ubicacion = ?, is_active = ? WHERE id = ?',
            [numero, capacidad, ubicacion || '', isActive !== undefined ? isActive : 1, id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.MESA_NOT_FOUND });
        }

        const actualizada = await db.get('SELECT * FROM mesas WHERE id = ?', [id]);
        console.log(`✅ Mesa actualizada: ${numero} (ID: ${id})`);
        res.json(actualizada);
    } catch (error) {
        console.error('Error en updateMesa:', error);
        res.status(500).json({ error: 'Error al actualizar mesa' });
    } finally {
        await db.close();
    }
};

export const deleteMesa = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        const result = await db.run('DELETE FROM mesas WHERE id = ?', [id]);
        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.MESA_NOT_FOUND });
        }

        console.log(`🗑️ Mesa eliminada: ID ${id}`);
        res.json({ message: 'Mesa eliminada correctamente' });
    } catch (error) {
        console.error('Error en deleteMesa:', error);
        res.status(500).json({ error: 'Error al eliminar mesa' });
    } finally {
        await db.close();
    }
};