# 🚀 Automazione Vercel - Setup Completo

## ⚡ Setup Automatico (Raccomandato)

### 1. Ottieni il Token Vercel
```bash
# Vai su https://vercel.com/account/tokens
# Crea un nuovo token e copialo
export VERCEL_TOKEN=il_tuo_token_qui
```

### 2. Esegui l'Automazione
```bash
# Configura automaticamente Vercel
node setup-vercel.js
```

### 3. Testa il Deployment
```bash
# Aspetta 2-3 minuti, poi testa
node test-deployment.js
```

---

## 🔧 Setup Manuale (Fallback)

Se l'automazione fallisce:

### 1. Vai su Vercel Dashboard
- Apri https://vercel.com/dashboard
- Seleziona il progetto `elo-manager`

### 2. Configura Environment Variables
- Vai su **Settings** → **Environment Variables**
- Clicca **Add New**
- **Name**: `DATABASE_URL`
- **Value**: `postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require`
- **Environments**: ✅ Production, ✅ Preview, ✅ Development
- Clicca **Save**

### 3. Redeploy
- Vai su **Deployments**
- Clicca sui 3 puntini dell'ultimo deployment
- Seleziona **Redeploy**

---

## 🧪 Test Manuale

Dopo il deploy, testa questi endpoint:

1. **Environment Variables**: https://elo-manager.vercel.app/api/debug
2. **Database Connection**: https://elo-manager.vercel.app/api/data
3. **Homepage**: https://elo-manager.vercel.app/
4. **Ranking**: https://elo-manager.vercel.app/ranking

---

## ✅ Verifica Funzionamento

L'app dovrebbe:
- ✅ Caricare la homepage senza errori
- ✅ Mostrare i giocatori nella classifica
- ✅ Permettere l'aggiunta di nuovi giocatori
- ✅ Salvare i dati nel database PostgreSQL

---

## 🆘 Troubleshooting

### Problema: "Failed to fetch data"
**Soluzione**: Le variabili d'ambiente non sono configurate su Vercel

### Problema: "Database connection failed"
**Soluzione**: Verifica che `DATABASE_URL` sia corretta e che il database Neon sia attivo

### Problema: "404 Not Found"
**Soluzione**: Il deploy non è completato, aspetta qualche minuto

---

## 📞 Supporto

Se hai problemi:
1. Controlla i log su Vercel Dashboard → Functions
2. Usa l'endpoint `/api/debug` per verificare le variabili
3. Verifica che il database Neon sia attivo
