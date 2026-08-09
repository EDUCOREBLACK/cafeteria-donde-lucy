import { Request, Response } from 'express';
import { openDB } from '../database/database';

// ============================================================
// CONSTANTES
// ============================================================
const ERROR_MESSAGES = {
    PRODUCTO_NOT_FOUND: 'Producto no encontrado',
    INVALID_ID: 'El id del producto es inválido',
    NAME_REQUIRED: 'Nombre y precio válido son obligatorios',
    PRICE_INVALID: 'El precio debe ser un número positivo',
    CATEGORY_NOT_FOUND: 'La categoría especificada no existe',
    DUPLICATE_NAME: 'Ya existe un producto con ese nombre',
    STOCK_INVALID: 'El stock no puede ser negativo'
};

// ============================================================
// UTILIDADES
// ============================================================
const normalizeText = (value: unknown): string => {
    return typeof value === 'string' ? value.trim() : '';
};

const parseOptionalInt = (value: unknown): number | null => {
    const parsed = Number(value);
    return Number.isInteger(parsed) ? parsed : null;
};

const isValidId = (id: number): boolean => {
    return Number.isInteger(id) && id > 0;
};

const isValidPrecio = (precio: number): boolean => {
    return Number.isFinite(precio) && precio >= 0;
};

// ============================================================
// CONTROLADORES
// ============================================================
export const getProductos = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const productos = await db.all(`
            SELECT p.*, c.nombre as categoria_nombre 
            FROM productos p
            LEFT JOIN categorias c ON p.categoria_id = c.id
            WHERE p.is_active = 1
            ORDER BY p.nombre
        `);
        res.json(productos);
    } catch (error) {
        console.error('Error en getProductos:', error);
        res.status(500).json({ error: 'Error al obtener productos' });
    } finally {
        await db.close();
    }
};

export const createProducto = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const nombre = normalizeText(req.body?.nombre);
        const descripcion = normalizeText(req.body?.descripcion);
        const precio = Number(req.body?.precio);
        const categoriaId = parseOptionalInt(req.body?.categoria_id);
        const stock = parseOptionalInt(req.body?.stock) ?? 0;
        const imagenUrl = normalizeText(req.body?.imagen_url);

        // Validar nombre y precio
        if (!nombre || !isValidPrecio(precio)) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_REQUIRED });
        }

        // Validar stock
        if (stock < 0) {
            return res.status(400).json({ error: ERROR_MESSAGES.STOCK_INVALID });
        }

        // Verificar categoría si se proporciona
        if (categoriaId) {
            const categoria = await db.get('SELECT id FROM categorias WHERE id = ?', [categoriaId]);
            if (!categoria) {
                return res.status(400).json({ error: ERROR_MESSAGES.CATEGORY_NOT_FOUND });
            }
        }

        // Verificar duplicado
        const existe = await db.get('SELECT id FROM productos WHERE nombre = ?', [nombre]);
        if (existe) {
            return res.status(400).json({ error: ERROR_MESSAGES.DUPLICATE_NAME });
        }

        const result = await db.run(
            `INSERT INTO productos (categoria_id, nombre, descripcion, precio, imagen_url, stock) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [categoriaId ?? null, nombre, descripcion, precio, imagenUrl || '', stock]
        );
        const nuevo = await db.get('SELECT * FROM productos WHERE id = ?', [result.lastID]);
        
        console.log(`✅ Producto creado: ${nombre} (ID: ${result.lastID})`);
        res.status(201).json(nuevo);
    } catch (error) {
        console.error('Error en createProducto:', error);
        res.status(500).json({ error: 'Error al crear producto' });
    } finally {
        await db.close();
    }
};

export const updateProducto = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);
        const nombre = normalizeText(req.body?.nombre);
        const descripcion = normalizeText(req.body?.descripcion);
        const precio = Number(req.body?.precio);
        const categoriaId = parseOptionalInt(req.body?.categoria_id);
        const stock = parseOptionalInt(req.body?.stock) ?? 0;
        const imagenUrl = normalizeText(req.body?.imagen_url);
        const isActive = req.body?.is_active !== undefined ? req.body.is_active : 1;

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        if (!nombre || !isValidPrecio(precio)) {
            return res.status(400).json({ error: ERROR_MESSAGES.NAME_REQUIRED });
        }

        if (stock < 0) {
            return res.status(400).json({ error: ERROR_MESSAGES.STOCK_INVALID });
        }

        // Verificar categoría si se proporciona
        if (categoriaId) {
            const categoria = await db.get('SELECT id FROM categorias WHERE id = ?', [categoriaId]);
            if (!categoria) {
                return res.status(400).json({ error: ERROR_MESSAGES.CATEGORY_NOT_FOUND });
            }
        }

        // Verificar duplicado (excluyendo el mismo producto)
        const existe = await db.get('SELECT id FROM productos WHERE nombre = ? AND id != ?', [nombre, id]);
        if (existe) {
            return res.status(400).json({ error: ERROR_MESSAGES.DUPLICATE_NAME });
        }

        const result = await db.run(
            `UPDATE productos SET categoria_id = ?, nombre = ?, descripcion = ?, 
             precio = ?, imagen_url = ?, stock = ?, is_active = ? WHERE id = ?`,
            [categoriaId ?? null, nombre, descripcion, precio, imagenUrl || '', stock, isActive, id]
        );

        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.PRODUCTO_NOT_FOUND });
        }

        const actualizado = await db.get('SELECT * FROM productos WHERE id = ?', [id]);
        console.log(`✅ Producto actualizado: ${nombre} (ID: ${id})`);
        res.json(actualizado);
    } catch (error) {
        console.error('Error en updateProducto:', error);
        res.status(500).json({ error: 'Error al actualizar producto' });
    } finally {
        await db.close();
    }
};

export const deleteProducto = async (req: Request, res: Response) => {
    const db = await openDB();
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({ error: ERROR_MESSAGES.INVALID_ID });
        }

        const result = await db.run('DELETE FROM productos WHERE id = ?', [id]);
        if (result.changes === 0) {
            return res.status(404).json({ error: ERROR_MESSAGES.PRODUCTO_NOT_FOUND });
        }

        console.log(`🗑️ Producto eliminado: ID ${id}`);
        res.json({ message: 'Producto eliminado correctamente' });
    } catch (error) {
        console.error('Error en deleteProducto:', error);
        res.status(500).json({ error: 'Error al eliminar producto' });
    } finally {
        await db.close();
    }
};