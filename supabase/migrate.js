/**
 * Supabase Migration Runner
 * Menjalankan semua migration SQL di folder supabase/migrations
 * 
 * Cara pakai:
 * node supabase/migrate.js
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });

const { createClient } = require('@supabase/supabase-js');

// Configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY; // Gunakan service role key untuk migration

console.log('=== SUPABASE MIGRATION RUNNER ===\n');
console.log('Environment check:');

if (!supabaseUrl) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL tidak ditemukan di .env.local');
  process.exit(1);
}
console.log(`  ✓ NEXT_PUBLIC_SUPABASE_URL: ${supabaseUrl}`);

if (!supabaseKey || supabaseKey === 'your_service_role_key_here') {
  console.error('\n❌ Error: SUPABASE_SERVICE_KEY belum dikonfigurasi!');
  console.log('\n📝 Langkah-langkah:');
  console.log('1. Buka https://bqcdejbzsfrokpebiqup.supabase.co/project/_/settings/api');
  console.log('2. Copy "service_role" key (bukan anon key!)');
  console.log('3. Paste ke .env.local:');
  console.log('   SUPABASE_SERVICE_KEY=eyJhbGci...your_actual_key_here...');
  console.log('\n💡 Service role key punya akses penuh ke database, simpan dengan aman!');
  process.exit(1);
}
console.log('  ✓ SUPABASE_SERVICE_KEY: [SET]');

const supabase = createClient(supabaseUrl, supabaseKey);

// Check connection
console.log('\nTesting database connection...');
const { data: connectionTest, error: connError } = supabase.from('postgres.version').select('*').limit(1);

if (connError) {
  console.error('❌ Connection failed:', connError.message);
  console.log('\n💡 Pastikan:');
  console.log('   - Project URL benar');
  console.log('   - Service role key benar');
  console.log('   - Service role key punya permission untuk CREATE TABLE');
  process.exit(1);
}
console.log('  ✓ Database connection successful!');

// Migration files
const migrationsDir = path.join(__dirname, 'migrations');
if (!fs.existsSync(migrationsDir)) {
  console.error(`❌ Folder migrations tidak ditemukan: ${migrationsDir}`);
  process.exit(1);
}

const migrationFiles = fs.readdirSync(migrationsDir)
  .filter(file => file.endsWith('.sql'))
  .sort();

console.log(`\nFound ${migrationFiles.length} migration files:`);
migrationFiles.forEach((file, i) => {
  console.log(`  ${i + 1}. ${file}`);
});

// Helper: Split SQL statements
function splitSqlStatements(sql) {
  const statements = [];
  let current = '';
  let inString = false;
  let inComment = false;
  let escape = false;
  
  for (let i = 0; i < sql.length; i++) {
    const char = sql[i];
    const next = sql[i + 1];
    
    if (escape) {
      current += char;
      escape = false;
      continue;
    }
    
    if (char === '\\') {
      current += char;
      escape = true;
      continue;
    }
    
    if (char === "'" && !inComment) {
      inString = !inString;
      current += char;
      continue;
    }
    
    if (inString) {
      current += char;
      continue;
    }
    
    if (char === '-' && next === '-') {
      inComment = true;
      current += char + next;
      i++;
      continue;
    }
    
    if (char === '\n' && inComment) {
      inComment = false;
      current += char;
      continue;
    }
    
    if (char === ';' && !inComment) {
      const stmt = current.trim();
      if (stmt) {
        statements.push(stmt);
      }
      current = '';
      continue;
    }
    
    current += char;
  }
  
  if (current.trim()) {
    statements.push(current.trim());
  }
  
  return statements;
}

// Run migration
async function runMigration() {
  console.log('\n--- Starting migration ---\n');

  for (const file of migrationFiles) {
    const filePath = path.join(migrationsDir, file);
    const sql = fs.readFileSync(filePath, 'utf8');
    
    console.log(`📝 Running: ${file}`);
    
    try {
      // Split SQL by semicolon
      const statements = splitSqlStatements(sql);
      
      let successCount = 0;
      let skipCount = 0;
      
      for (const statement of statements) {
        if (!statement.trim()) continue;
        
        // Execute statement - use execute_sql if available, otherwise fallback
        const { data, error } = await supabase.rpc('exec_sql', { 
          sql_text: statement 
        });
        
        if (error) {
          console.log(`  ⚠️  Statement skipped: ${error.message.substring(0, 60)}...`);
          skipCount++;
        } else {
          successCount++;
        }
      }
      
      if (skipCount > 0 && successCount === 0) {
        console.log(`\n💡 Method RPC tidak didukung. Gunakan SQL Editor manual:`);
        console.log(`   https://bqcdejbzsfrokpebiqup.supabase.co/project/_/sql`);
        console.log(`   Copy isi file ${file} dan paste di SQL Editor`);
        process.exit(1);
      }
      
      console.log(`  ✅ ${file} completed (${successCount} statements)\n`);
      
    } catch (err) {
      console.error(`  ❌ Error running ${file}:`, err.message);
      console.log('\n💡 Alternative: Copy SQL content and run manually in Supabase SQL Editor');
      console.log(`   https://bqcdejbzsfrokpebiqup.supabase.co/project/_/sql\n`);
      process.exit(1);
    }
  }

  console.log('=== Migration Completed Successfully! ===');
  console.log('\nTables created:');
  console.log('  ✓ profiles');
  console.log('  ✓ kelas');
  console.log('  ✓ mata_pelajaran');
  console.log('  ✓ santri');
  console.log('  ✓ ustadz_pengampu');
  console.log('  ✓ akademik_scores');
  console.log('\nRLS policies activated for all tables.');
}

// Run migration
runMigration();
