import { openDB, initDB } from './backend/src/database/database';

const test = async () => {
    console.log('🚀 Probando SQLite...');
    
    try {
        // Inicializar base de datos
        await initDB();
        
        // Abrir conexión
        const db = await openDB();
        
        // Insertar categorías de prueba
        await db.run(`
            INSERT OR IGNORE INTO categorias (nombre, icono) 
            VALUES 
                ('Pasteles', '🎂'),
                ('Bebidas', '☕'),
                ('Desayunos', '🍳'),
                ('Tortas', '🎂'),
                ('Postres', '🍰')
        `);
        
        // Consultar datos
        const categorias = await db.all('SELECT * FROM categorias');
        console.log('📋 Categorías en la base de datos:');
        categorias.forEach((cat: any) => {
            console.log(`   ${cat.icono} ${cat.nombre} (ID: ${cat.id})`);
        });
        
        // Insertar un producto de prueba
        await db.run(`
            INSERT OR IGNORE INTO productos (categoria_id, nombre, descripcion, precio, stock)
            VALUES (1, 'Pastel de Chocolate', 'Delicioso pastel de chocolate', 25.00, 10)
        `);
        
        // Consultar productos
        const productos = await db.all(`
            SELECT p.*, c.nombre as categoria_nombre 
            FROM productos p
            JOIN categorias c ON p.categoria_id = c.id
        `);
        console.log('\n📦 Productos:');
        productos.forEach((prod: any) => {
            console.log(`   ${prod.nombre} - $${prod.precio} (${prod.categoria_nombre})`);
        });
        
        await db.close();
        console.log('\n✅ ¡Prueba exitosa! SQLite funciona correctamente.');
        
    } catch (error) {
        console.error('❌ Error:', error);
    }
};

test();
