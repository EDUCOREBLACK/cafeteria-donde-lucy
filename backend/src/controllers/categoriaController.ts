import { Request, Response } from 'express';
import { openDB } from '../database/database';

// ============================================================
// CONSTANTES
// ============================================================
const ERROR_MESSAGES = {
    CATEGORIA_NOT_FOUND: 'Categoría no encontrada',
    INVALID_ID: 'El id de la categoría es inválido',
    NAME_REQUIRED: 'El nombre es obligatorio',
    NAME_TOO_SHORT: 'El nombre debe tener al menos 2 caracteres',
    NAME_TOO_LONG: 'El nombre no puede tener más de 50 caracteres'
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
export const getCategorias = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const categorias = await db.all('SELECT * FROM categorias ORDER BY nombre');
        res.json(categorias);
    } catch (error) {
        console.error('Error en getCategorias:', error);
        res.status(500).json({ error: 'Error al obtener categorías' });
    } finally {
        await db.close();
    }
};

export const createCategoria = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const nombre = normalizeText(req.body?.nombre);
        const icono = normalizeText(req.body?.icono) || '📦';

        if (!nombre) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_REQUIRED });
        }

        if (nombre.length < 2) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_TOO_SHORT });
        }

        if (nombre.length > 50) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_TOO_LONG });
        }

        const result = await db.run(
            'INSERT INTO categorias (nombre, icono) VALUES (?, ?)',
            [nombre, icono]
        );
        const nueva = await db.get('SELECT * FROM categorias WHERE id = ?', [result.lastID]);
        
        console.log(`✅ Categoría creada: ${nombre} (ID: ${result.lastID})`);
        res.status(201).json(nueva);
    } catch (error) {
        console.error('Error en createCategoria:', error);
        res.status(500).json({ error: 'Error al crear categoría' });
    } finally {
        await db.close();
    }
};

export const updateCategoria = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);
        const nombre = normalizeText(req.body?.nombre);
        const icono = normalizeText(req.body?.icono);

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        if (!nombre) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_REQUIRED });
        }

        if (nombre.length < 2) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_TOO_SHORT });
        }

        const result = await db.run(
            'UPDATE categorias SET nombre = ?, icono = ? WHERE id = ?',
            [nombre, icono || '📦', id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.CATEGORIA_NOT_FOUND });
        }

        const actualizada = await db.get('SELECT * FROM categorias WHERE id = ?', [id]);
        console.log(`✅ Categoría actualizada: ${nombre} (ID: ${id})`);
        res.json(actualizada);
    } catch (error) {
        console.error('Error en updateCategoria:', error);
        res.status(500).json({ error: 'Error al actualizar categoría' });
    } finally {
        await db.close();
    }
};

export const deleteCategoria = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        const result = await db.run('DELETE FROM categorias WHERE id = ?', [id]);
        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.CATEGORIA_NOT_FOUND });
        }

        console.log(`🗑️ Categoría eliminada: ID ${id}`);
        res.json({ message: 'Categoría eliminada correctamente' });
    } catch (error) {
        console.error('Error en deleteCategoria:', error);
        res.status(500).json({ error: 'Error al eliminar categoría' });
    } finally {
        await db.close();
    }
};