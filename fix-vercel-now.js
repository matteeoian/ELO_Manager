#!/usr/bin/env node

// Configurazione con Project ID
const PROJECT_ID = 'prj_Pf11KxTyiqwKnCVfWkAnCO6JiL58';
const DATABASE_URL = 'postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require';

console.log('🚨 CONFIGURAZIONE URGENTE VERCEL 🚨');
console.log(`📋 Project ID: ${PROJECT_ID}`);
console.log('');

console.log('🔧 ISTRUZIONI MANUALI IMMEDIATE:');
console.log('');
console.log('1. Vai su: https://vercel.com/dashboard');
console.log('2. Cerca il progetto con ID:', PROJECT_ID);
console.log('3. Clicca sul progetto');
console.log('4. Vai su Settings → Environment Variables');
console.log('5. Clicca "Add New"');
console.log('6. Name: DATABASE_URL');
console.log('7. Value:', DATABASE_URL);
console.log('8. Environments: ✅ Production, ✅ Preview, ✅ Development');
console.log('9. Clicca "Save"');
console.log('10. Vai su Deployments → Redeploy');
console.log('');
console.log('⏳ Aspetta 2-3 minuti, poi testa:');
console.log('   https://elo-manager.vercel.app/api/debug');
console.log('   https://elo-manager.vercel.app/api/data');
console.log('   https://elo-manager.vercel.app/');
console.log('');
console.log('🎯 Una volta configurato, i giocatori appariranno!');
