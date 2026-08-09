import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

const dbPath = path.resolve(__dirname, 'database/cafetal.db');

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

const main = async () => {
    const db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    try {
        console.log('🔄 Iniciando migración de reservas_productos...');

        await ensureColumn(db, 'reservas_productos', 'mensaje_personalizado', "TEXT DEFAULT ''");
        await ensureColumn(db, 'reservas_productos', 'producto_nombre', 'TEXT');
        await ensureColumn(db, 'reservas_productos', 'precio_reservado', 'DECIMAL(10,2)');
        await ensureColumn(db, 'productos', 'is_active', 'BOOLEAN DEFAULT 1');

        const tableInfo = await db.all('PRAGMA table_info(reservas_productos)');
        console.log('\n📋 Estructura final de reservas_productos:');
        console.table(tableInfo);
    } finally {
        await db.close();
        console.log('\n🔒 Conexión cerrada correctamente.');
    }
};

main().catch((error) => {
    console.error('❌ Error en la migración:', error);
    process.exit(1);
});
