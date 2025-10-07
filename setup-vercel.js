#!/usr/bin/env node

const https = require('https');
const { execSync } = require('child_process');

// Configurazione
const VERCEL_TOKEN = process.env.VERCEL_TOKEN;
const PROJECT_NAME = 'elo-manager'; // Nome del progetto su Vercel
const DATABASE_URL = 'postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require';

if (!VERCEL_TOKEN) {
    console.error('❌ VERCEL_TOKEN non trovato!');
    console.log('Per ottenere il token:');
    console.log('1. Vai su https://vercel.com/account/tokens');
    console.log('2. Crea un nuovo token');
    console.log('3. Esegui: export VERCEL_TOKEN=il_tuo_token');
    process.exit(1);
}

async function makeVercelRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'api.vercel.com',
            port: 443,
            path: path,
            method: method,
            headers: {
                'Authorization': `Bearer ${VERCEL_TOKEN}`,
                'Content-Type': 'application/json',
            }
        };

        const req = https.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    const result = JSON.parse(body);
                    resolve({ status: res.statusCode, data: result });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', reject);
        
        if (data) {
            req.write(JSON.stringify(data));
        }
        
        req.end();
    });
}

async function setupVercel() {
    try {
        console.log('🚀 Configurazione automatica Vercel...\n');

        // 1. Ottieni lista progetti
        console.log('📋 Recupero progetti...');
        const projectsResponse = await makeVercelRequest('GET', '/v9/projects');
        
        if (projectsResponse.status !== 200) {
            throw new Error(`Errore nel recupero progetti: ${projectsResponse.status}`);
        }

        const project = projectsResponse.data.projects?.find(p => p.name === PROJECT_NAME);
        if (!project) {
            throw new Error(`Progetto "${PROJECT_NAME}" non trovato su Vercel`);
        }

        console.log(`✅ Progetto trovato: ${project.name} (${project.id})`);

        // 2. Aggiungi variabile d'ambiente
        console.log('🔧 Configurazione variabile DATABASE_URL...');
        const envResponse = await makeVercelRequest('POST', `/v9/projects/${project.id}/env`, {
            key: 'DATABASE_URL',
            value: DATABASE_URL,
            type: 'encrypted',
            target: ['production', 'preview', 'development']
        });

        if (envResponse.status === 200) {
            console.log('✅ Variabile DATABASE_URL configurata!');
        } else if (envResponse.status === 409) {
            console.log('⚠️  Variabile DATABASE_URL già esistente, aggiornamento...');
            // Prova ad aggiornare la variabile esistente
            const updateResponse = await makeVercelRequest('PATCH', `/v9/projects/${project.id}/env/DATABASE_URL`, {
                value: DATABASE_URL,
                target: ['production', 'preview', 'development']
            });
            
            if (updateResponse.status === 200) {
                console.log('✅ Variabile DATABASE_URL aggiornata!');
            } else {
                console.log('⚠️  Impossibile aggiornare, potrebbe essere già configurata correttamente');
            }
        } else {
            console.log(`⚠️  Errore configurazione variabile: ${envResponse.status}`);
        }

        // 3. Trigger redeploy
        console.log('🔄 Trigger redeploy...');
        const deployResponse = await makeVercelRequest('POST', `/v13/deployments`, {
            name: PROJECT_NAME,
            project: project.id,
            target: 'production'
        });

        if (deployResponse.status === 200) {
            console.log('✅ Redeploy avviato!');
            console.log(`🌐 URL: https://${deployResponse.data.url}`);
        } else {
            console.log('⚠️  Redeploy automatico fallito, fai redeploy manuale su Vercel');
        }

        console.log('\n🎉 Configurazione completata!');
        console.log('⏳ Aspetta 2-3 minuti per il deploy, poi testa:');
        console.log(`   https://${project.name}.vercel.app/api/debug`);
        console.log(`   https://${project.name}.vercel.app/api/data`);

    } catch (error) {
        console.error('❌ Errore:', error.message);
        console.log('\n🔧 Fallback manuale:');
        console.log('1. Vai su https://vercel.com/dashboard');
        console.log('2. Seleziona il progetto');
        console.log('3. Settings → Environment Variables');
        console.log('4. Aggiungi: DATABASE_URL =', DATABASE_URL);
        console.log('5. Redeploy');
    }
}

setupVercel();
