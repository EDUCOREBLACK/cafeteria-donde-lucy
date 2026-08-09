import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

const dbPath = path.resolve(__dirname, '../../../database/cafetal.db');

export const openDB = async (): Promise<Database> => {
    return open({
        filename: dbPath,
        driver: sqlite3.Database
    });
};

const ensureColumn = async (db: Database, tableName: string, columnName: string, definition: string) => {
    try {
        await db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
        console.log(`✅ Columna agregada: ${tableName}.${columnName}`);
    } catch (error: any) {
        const message = error?.message?.toLowerCase() || '';
        if (message.includes('duplicate column name') || message.includes('already exists')) {
            console.log(`ℹ️ La columna ya existe: ${tableName}.${columnName}`);
            return;
        }
        throw error;
    }
};

export const initDB = async () => {
    const db = await openDB();

    try {
        await db.exec(`
            CREATE TABLE IF NOT EXISTS usuarios (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                telefono TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.exec(`
            CREATE TABLE IF NOT EXISTS categorias (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nombre TEXT UNIQUE NOT NULL,
                icono TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.exec(`
            CREATE TABLE IF NOT EXISTS productos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                categoria_id INTEGER,
                nombre TEXT NOT NULL,
                descripcion TEXT,
                precio DECIMAL(10,2) NOT NULL,
                imagen_url TEXT,
                stock INTEGER DEFAULT 0,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (categoria_id) REFERENCES categorias(id)
            )
        `);

        await ensureColumn(db, 'productos', 'is_active', 'BOOLEAN DEFAULT 1');

        await db.exec(`
            CREATE TABLE IF NOT EXISTS mesas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                numero TEXT UNIQUE NOT NULL,
                capacidad INTEGER NOT NULL DEFAULT 4,
                ubicacion TEXT,
                is_active BOOLEAN DEFAULT 1,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.exec(`
            CREATE TABLE IF NOT EXISTS reservas_mesas (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER,
                mesa_id INTEGER,
                fecha DATE NOT NULL,
                hora TIME NOT NULL,
                personas INTEGER NOT NULL,
                estado TEXT DEFAULT 'pendiente',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
                FOREIGN KEY (mesa_id) REFERENCES mesas(id)
            )
        `);

        await ensureColumn(db, 'reservas_mesas', 'notas', "TEXT DEFAULT ''");

        await db.exec(`
            CREATE TABLE IF NOT EXISTS reservas_productos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER,
                producto_id INTEGER,
                cantidad INTEGER NOT NULL,
                fecha_retiro DATE NOT NULL,
                mensaje_personalizado TEXT DEFAULT '',
                producto_nombre TEXT,
                precio_reservado DECIMAL(10,2),
                estado TEXT DEFAULT 'pendiente',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id),
                FOREIGN KEY (producto_id) REFERENCES productos(id)
            )
        `);

        await ensureColumn(db, 'reservas_productos', 'mensaje_personalizado', "TEXT DEFAULT ''");
        await ensureColumn(db, 'reservas_productos', 'producto_nombre', 'TEXT');
        await ensureColumn(db, 'reservas_productos', 'precio_reservado', 'DECIMAL(10,2)');

        await db.exec(`
            CREATE TABLE IF NOT EXISTS pedidos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                usuario_id INTEGER,
                total DECIMAL(10,2) NOT NULL,
                estado TEXT DEFAULT 'pendiente',
                tipo_entrega TEXT DEFAULT 'local',
                direccion_entrega TEXT,
                notas TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
            )
        `);

        await db.exec(`
            CREATE TABLE IF NOT EXISTS detalle_pedidos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                pedido_id INTEGER,
                producto_id INTEGER,
                cantidad INTEGER NOT NULL,
                precio_unitario DECIMAL(10,2) NOT NULL,
                subtotal DECIMAL(10,2) NOT NULL,
                FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
                FOREIGN KEY (producto_id) REFERENCES productos(id)
            )
        `);

        console.log('✅ Base de datos SQLite inicializada correctamente');
        console.log('📋 Tablas creadas: usuarios, categorias, productos, mesas, reservas_mesas, reservas_productos, pedidos, detalle_pedidos');
    } finally {
        await db.close();
    }
};