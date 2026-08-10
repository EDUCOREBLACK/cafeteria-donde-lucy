import { Request, Response } from 'express';
import { openDB } from '../database/database';

const normalizeText = (value: unknown): string => {
    return typeof value === 'string' ? value.trim() : '';
};

export const getSiteConfig = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const rows = await db.all('SELECT clave, valor FROM configuracion_sitio ORDER BY clave');
        const config: Record<string, string> = {};
        rows.forEach((row: any) => {
            config[row.clave] = row.valor;
        });
        res.json(config);
    } catch (error) {
        console.error('Error en getSiteConfig:', error);
        res.status(500).json({ error: 'Error al obtener configuración del sitio' });
    } finally {
        await db.close();
    }
};

export const updateSiteConfig = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const { clave, valor } = req.body;

        if (!clave) {
            return res.status(400).json({ error: 'La clave es obligatoria' });
        }

        await db.run(
            'UPDATE configuracion_sitio SET valor = ?, updated_at = CURRENT_TIMESTAMP WHERE clave = ?',
            [normalizeText(valor), clave]
        );

        res.json({ message: 'Configuración actualizada', clave, valor });
    } catch (error) {
        console.error('Error en updateSiteConfig:', error);
        res.status(500).json({ error: 'Error al actualizar configuración del sitio' });
    } finally {
        await db.close();
    }
};

export const getResenasAdmin = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const resenas = await db.all('SELECT * FROM reseñas ORDER BY created_at DESC');
        res.json(resenas);
    } catch (error) {
        console.error('Error en getResenasAdmin:', error);
        res.status(500).json({ error: 'Error al obtener reseñas' });
    } finally {
        await db.close();
    }
};

export const createResenaAdmin = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const { cliente_nombre, cliente_foto, calificacion, testimonio, is_active } = req.body;

        if (!cliente_nombre || !testimonio) {
            return res.status(400).json({ error: 'Nombre y testimonio son obligatorios' });
        }

        const result = await db.run(
            `INSERT INTO reseñas (cliente_nombre, cliente_foto, calificacion, testimonio, is_active) VALUES (?, ?, ?, ?, ?)`,
            [cliente_nombre, cliente_foto || '', Number(calificacion) || 5, testimonio, is_active !== undefined ? Number(is_active) : 1]
        );

        const nueva = await db.get('SELECT * FROM reseñas WHERE id = ?', [result.lastID]);
        res.status(201).json(nueva);
    } catch (error) {
        console.error('Error en createResenaAdmin:', error);
        res.status(500).json({ error: 'Error al crear reseña' });
    } finally {
        await db.close();
    }
};

export const updateResenaAdmin = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const { id } = req.params;
        const { cliente_nombre, cliente_foto, calificacion, testimonio, is_active } = req.body;

        await db.run(
            `UPDATE reseñas SET cliente_nombre = ?, cliente_foto = ?, calificacion = ?, testimonio = ?, is_active = ? WHERE id = ?`,
            [cliente_nombre, cliente_foto || '', Number(calificacion) || 5, testimonio, is_active !== undefined ? Number(is_active) : 1, id]
        );

        const actualizada = await db.get('SELECT * FROM reseñas WHERE id = ?', [id]);
        res.json(actualizada);
    } catch (error) {
        console.error('Error en updateResenaAdmin:', error);
        res.status(500).json({ error: 'Error al actualizar reseña' });
    } finally {
        await db.close();
    }
};

export const deleteResenaAdmin = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const { id } = req.params;
        await db.run('DELETE FROM reseñas WHERE id = ?', [id]);
        res.json({ message: 'Reseña eliminada correctamente' });
    } catch (error) {
        console.error('Error en deleteResenaAdmin:', error);
        res.status(500).json({ error: 'Error al eliminar reseña' });
    } finally {
        await db.close();
    }
};

export const getSiteImages = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const imagenes = await db.all('SELECT * FROM imagenes ORDER BY created_at DESC');
        res.json(imagenes);
    } catch (error) {
        console.error('Error en getSiteImages:', error);
        res.status(500).json({ error: 'Error al obtener imágenes del sitio' });
    } finally {
        await db.close();
    }
};

export const createSiteImage = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const { nombre_original, nombre_archivo, ruta, tipo, entidad, entidad_id, es_principal } = req.body;

        const result = await db.run(
            `INSERT INTO imagenes (nombre_original, nombre_archivo, ruta, tipo, entidad, entidad_id, es_principal) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [nombre_original, nombre_archivo, ruta, tipo || 'site', entidad || 'sitio', entidad_id || null, es_principal ? 1 : 0]
        );

        const nueva = await db.get('SELECT * FROM imagenes WHERE id = ?', [result.lastID]);
        res.status(201).json(nueva);
    } catch (error) {
        console.error('Error en createSiteImage:', error);
        res.status(500).json({ error: 'Error al crear imagen del sitio' });
    } finally {
        await db.close();
    }
};
