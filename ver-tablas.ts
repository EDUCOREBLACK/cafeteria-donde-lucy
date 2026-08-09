import { openDB } from './backend/src/database/database';

const verTablas = async () => {
    console.log('🔍 Conectando a la base de datos...');
    
    const db = await openDB();
    
    // Ver todas las tablas
    const tablas = await db.all(`
        SELECT name FROM sqlite_master 
        WHERE type='table' 
        ORDER BY name
    `);
    
    console.log('\n📋 TABLAS EN LA BASE DE DATOS:');
    console.log('═'.repeat(40));
    tablas.forEach((t: any) => {
        console.log(`   ✅ ${t.name}`);
    });
    console.log('═'.repeat(40));
    console.log(`Total: ${tablas.length} tablas`);
    
    await db.close();
};

verTablas();
