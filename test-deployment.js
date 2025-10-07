#!/usr/bin/env node

const https = require('https');

const PROJECT_URL = 'https://elo-manager.vercel.app';

async function testEndpoint(path, description) {
    return new Promise((resolve) => {
        const url = `${PROJECT_URL}${path}`;
        console.log(`🧪 Test: ${description}`);
        console.log(`   URL: ${url}`);
        
        const req = https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                const success = res.statusCode === 200;
                console.log(`   Status: ${res.statusCode} ${success ? '✅' : '❌'}`);
                
                if (success && data) {
                    try {
                        const json = JSON.parse(data);
                        if (path === '/api/debug') {
                            console.log(`   DATABASE_URL: ${json.DATABASE_URL ? '✅ Presente' : '❌ Mancante'}`);
                        } else if (path === '/api/data') {
                            const hasPlayers = json.players && json.players.length > 0;
                            console.log(`   Players: ${hasPlayers ? `✅ ${json.players.length} trovati` : '⚠️ Nessun player'}`);
                        }
                    } catch (e) {
                        console.log(`   Response: ${data.substring(0, 100)}...`);
                    }
                } else {
                    console.log(`   Error: ${data.substring(0, 200)}`);
                }
                console.log('');
                resolve(success);
            });
        });

        req.on('error', (err) => {
            console.log(`   ❌ Network Error: ${err.message}`);
            console.log('');
            resolve(false);
        });

        req.setTimeout(10000, () => {
            console.log(`   ❌ Timeout`);
            console.log('');
            req.destroy();
            resolve(false);
        });
    });
}

async function testDeployment() {
    console.log('🚀 Test Deployment Vercel\n');
    console.log(`🌐 Testing: ${PROJECT_URL}\n`);

    const tests = [
        { path: '/api/debug', desc: 'Environment Variables' },
        { path: '/api/data', desc: 'Database Connection' },
        { path: '/', desc: 'Homepage Redirect' },
        { path: '/ranking', desc: 'Ranking Page' }
    ];

    let passed = 0;
    for (const test of tests) {
        const success = await testEndpoint(test.path, test.desc);
        if (success) passed++;
        
        // Pausa tra i test
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    console.log(`📊 Risultati: ${passed}/${tests.length} test superati`);
    
    if (passed === tests.length) {
        console.log('🎉 Tutto funziona perfettamente!');
    } else if (passed >= 2) {
        console.log('⚠️  Parzialmente funzionante, controlla i dettagli sopra');
    } else {
        console.log('❌ Problemi significativi, verifica la configurazione');
    }
}

testDeployment();
