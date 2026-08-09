import { openDB } from './backend/src/database/database';

const insertarDatos = async () => {
    console.log('🚀 Insertando datos de prueba...');
    
    try {
        const db = await openDB();

        // ============================================================
        // 1. INSERTAR MESAS
        // ============================================================
        console.log('\n📋 Insertando mesas...');
        await db.run(`
            INSERT OR IGNORE INTO mesas (numero, capacidad, ubicacion) VALUES 
            ('Mesa 1', 4, 'Terraza'),
            ('Mesa 2', 4, 'Interior'),
            ('Mesa 3', 6, 'Terraza'),
            ('Mesa 4', 2, 'Interior'),
            ('Mesa 5', 8, 'VIP')
        `);

        // ============================================================
        // 2. INSERTAR CATEGORÍAS (si no existen)
        // ============================================================
        console.log('📦 Insertando categorías...');
        await db.run(`
            INSERT OR IGNORE INTO categorias (nombre, icono) VALUES 
            ('Pasteles', '🎂'),
            ('Bebidas', '☕'),
            ('Desayunos', '🍳'),
            ('Tortas', '🎂'),
            ('Postres', '🍰')
        `);

        // ============================================================
        // 3. INSERTAR PRODUCTOS
        // ============================================================
        console.log('🎂 Insertando productos...');
        await db.run(`
            INSERT OR IGNORE INTO productos (categoria_id, nombre, descripcion, precio, stock) VALUES 
            (1, 'Pastel de Chocolate', 'Delicioso pastel de chocolate', 25.00, 10),
            (1, 'Pastel de Vainilla', 'Suave pastel de vainilla', 22.00, 8),
            (2, 'Café Americano', 'Café negro de especialidad', 3.50, 50),
            (2, 'Capuchino', 'Café con leche espumada', 4.50, 40),
            (3, 'Desayuno Americano', 'Huevos, tocino y pan', 12.00, 15)
        `);

        // ============================================================
        // 4. VERIFICAR DATOS INSERTADOS
        // ============================================================
        console.log('\n📊 VERIFICANDO DATOS:');

        const mesas = await db.all('SELECT * FROM mesas');
        console.log(`\n🪑 Mesas (${mesas.length}):`);
        mesas.forEach((m: any) => {
            console.log(`   ${m.numero} - ${m.capacidad} personas - ${m.ubicacion}`);
        });

        const categorias = await db.all('SELECT * FROM categorias');
        console.log(`\n📋 Categorías (${categorias.length}):`);
        categorias.forEach((c: any) => {
            console.log(`   ${c.icono} ${c.nombre}`);
        });

        const productos = await db.all('SELECT * FROM productos');
        console.log(`\n🎂 Productos (${productos.length}):`);
        productos.forEach((p: any) => {
            console.log(`   ${p.nombre} - $${p.precio} (Stock: ${p.stock})`);
        });

        await db.close();
        console.log('\n✅ ¡Datos insertados correctamente!');

    } catch (error) {
        console.error('❌ Error:', error);
    }
};

insertarDatos();