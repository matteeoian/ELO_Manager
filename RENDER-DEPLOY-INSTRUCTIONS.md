# 🚀 Deploy su Render - Istruzioni Step-by-Step

## 📋 **CONFIGURAZIONE RENDER:**

### **1. Vai su Render:**
- Apri: https://render.com
- Clicca **"Get Started for Free"**
- Login con **GitHub**

### **2. Crea nuovo Web Service:**
- Clicca **"New"** → **"Web Service"**
- Seleziona **"Connect a repository"**
- Scegli il repo: **`torneottino/ELO_Manager`**

### **3. Configurazione del Service:**
```
Name: elo-manager
Region: Oregon (US West)
Branch: main
Runtime: Node
Build Command: npm run build
Start Command: npm start
```

### **4. Environment Variables:**
Clicca **"Add Environment Variable"** e aggiungi:
```
Key: DATABASE_URL
Value: postgresql://neondb_owner:npg_QaHw1W3GbcON@ep-crimson-recipe-aglh7bqf-pooler.c-2.eu-central-1.aws.neon.tech/neondb?sslmode=require
```

```
Key: NODE_ENV
Value: production
```

### **5. Deploy:**
- Clicca **"Create Web Service"**
- Aspetta il build (2-3 minuti)
- L'app sarà disponibile su: `https://elo-manager.onrender.com`

---

## ✅ **VERIFICA FUNZIONAMENTO:**

Dopo il deploy, testa questi endpoint:
- https://elo-manager.onrender.com/api/debug
- https://elo-manager.onrender.com/api/data
- https://elo-manager.onrender.com/

---

## 🆘 **TROUBLESHOOTING:**

### Se il build fallisce:
1. Controlla i log di build su Render
2. Verifica che `package.json` sia corretto
3. Assicurati che Node.js 18+ sia selezionato

### Se l'app non si avvia:
1. Controlla i log di runtime
2. Verifica le environment variables
3. Testa la connessione al database

### Se il database non funziona:
1. Verifica che `DATABASE_URL` sia corretta
2. Controlla che Neon DB sia attivo
3. Testa la connessione: `psql $DATABASE_URL`

---

## 🎉 **RISULTATO ATTESO:**

- ✅ App online su Render
- ✅ Database PostgreSQL funzionante
- ✅ Giocatori visibili nella classifica
- ✅ Tutte le funzionalità operative
- ✅ Completamente gratuito

**Procedi con questi passi e dimmi quando hai finito!** 🚀
