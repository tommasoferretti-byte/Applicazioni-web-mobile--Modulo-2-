# JBudget – Applicazione Web/Mobile per Gestione Budget

> Applicazione web responsive per la gestione del budget familiare, fruibile sia da browser desktop che da dispositivi mobili.

---

## Indice

1. [Requisiti implementati](#-requisiti-implementati)
2. [Architettura](#-architettura)
3. [Stack tecnologico](#-stack-tecnologico)
4. [Containerizzazione Docker](#-containerizzazione-docker)
5. [Avvio rapido (Docker Desktop)](#-avvio-rapido-docker-desktop)
6. [Avvio sviluppo locale (senza Docker)](#-avvio-sviluppo-locale-senza-docker)
7. [Pipeline CI/CD](#-pipeline-cicd)
8. [Test automatici](#-test-automatici)
9. [API Endpoints](#-api-endpoints)
10. [Schema Database](#-schema-database)
11. [Variabili d'ambiente](#-variabili-dambiente)
12. [Deploy su Cloud](#-deploy-su-cloud)
13. [Funzionalità](#-funzionalità)
14. [Sicurezza](#-sicurezza)
15. [Autori](#-autori)

---

## ✅ Requisiti Implementati

| Requisito | Stato | Note |
|-----------|-------|------|
| Fruibilità Web/Mobile | ✅ | React SPA responsive, mobile-first |
| Pattern MVC / SPA | ✅ | React + Express + Sequelize |
| Backend + DBMS | ✅ | Node.js/Express + PostgreSQL |
| Autenticazione JWT | ✅ | Access token + Refresh token rotation |
| Containerizzazione Docker | ✅ | Dockerfile backend + frontend + compose |
| Pipeline CI/CD | ✅ | GitHub Actions (CI test/lint/build + CD push) |
| Test automatici | ✅ | Jest + Supertest (auth, transazioni, health) |
| Documentazione completa | ✅ | Questo README |

---

## 🏗️ Architettura

```
┌─────────────────────────────────────────────────────────┐
│                    Browser / App Mobile                  │
│              http://localhost:8080  (Docker)             │
│              http://<IP>:8080       (rete locale)        │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP
┌────────────────────────▼────────────────────────────────┐
│           NGINX (container: jbudget-client :80)         │
│  • Serve i file statici React (Vite build)              │
│  • Proxy /api/*  →  server:5000                         │
│  • Proxy /health →  server:5000/health                  │
└───────────┬─────────────────────────┬───────────────────┘
            │ /api/*                  │ static files
┌───────────▼───────────┐    ┌────────▼──────────────────┐
│  Node.js/Express      │    │  React SPA (HTML/JS/CSS)  │
│  (container: server)  │    │  Serviti da Nginx          │
│  porta interna: 5000  │    └───────────────────────────┘
└───────────┬───────────┘
            │ Sequelize ORM
┌───────────▼───────────┐
│   PostgreSQL 15       │
│  (container: db)      │
│  Volume: pgdata       │
└───────────────────────┘
```

### Struttura del progetto

```
Applicazioni-web-mobile--Modulo-2-/
├── .github/
│   └── workflows/
│       ├── ci.yml          # CI: test backend + lint frontend + build Docker
│       └── cd.yml          # CD: push immagini su ghcr.io
│
├── client/                 # Frontend React (Vite)
│   ├── Dockerfile          # Build multi-stage: Node → Nginx
│   ├── nginx.conf          # Configurazione Nginx (proxy + SPA routing)
│   └── src/
│       ├── components/     # Componenti riutilizzabili
│       ├── pages/          # Pagine (Login, Register, Dashboard, Profile)
│       ├── services/       # Layer API (Axios)
│       └── context/        # AuthContext (stato globale)
│
├── server/                 # Backend Node.js + Express
│   ├── Dockerfile          # Build multi-stage: installa deps → runtime non-root
│   ├── tests/              # Test automatici Jest + Supertest
│   │   ├── health.test.js
│   │   ├── auth.test.js
│   │   └── transactions.test.js
│   └── src/
│       ├── app.js          # Express app (senza avvio server, usato nei test)
│       ├── server.js       # Entry point: connette DB e avvia app.listen()
│       ├── config/         # Configurazione Sequelize
│       ├── controllers/    # Logica business (auth, transazioni, tag)
│       ├── models/         # Modelli Sequelize (User, Transaction, Tag, RefreshToken)
│       ├── routes/         # Definizione route API
│       └── middleware/     # auth JWT middleware
│
├── docker-compose.yml      # Orchestrazione: db + server + client
├── .env.example            # Template variabili d'ambiente
└── README.md               # Questa documentazione
```

---

## 🛠️ Stack Tecnologico

### Frontend
| Tecnologia | Versione | Scopo |
|------------|----------|-------|
| React | 18.2 | Framework UI |
| React Router | 6 | Routing SPA |
| Axios | 1.6 | Client HTTP |
| Chart.js | 4.4 | Grafici statistiche |
| Vite | 5.0 | Build tool |
| Nginx | 1.25 | Web server (produzione) |

### Backend
| Tecnologia | Versione | Scopo |
|------------|----------|-------|
| Node.js | 18+ | Runtime |
| Express | 4.18 | Framework web |
| PostgreSQL | 15 | Database produzione |
| SQLite | in-memory | Database test |
| Sequelize | 6.35 | ORM |
| JWT | 9.0 | Autenticazione |
| bcryptjs | 2.4 | Hashing password |
| Helmet | 7.1 | HTTP security headers |

### DevOps
| Tecnologia | Scopo |
|------------|-------|
| Docker | Containerizzazione |
| Docker Compose | Orchestrazione multi-container |
| GitHub Actions | CI/CD automatizzato |
| Jest + Supertest | Test automatici backend |
| ghcr.io | Registry immagini Docker |

---

## 🐳 Containerizzazione Docker

Il progetto è composto da **3 container** orchestrati con Docker Compose:

### Container `db` – PostgreSQL 15
- Immagine ufficiale `postgres:15-alpine`
- Dati persistiti nel volume Docker `pgdata` (non perdi i dati al riavvio)
- Health check integrato: attende che il DB sia pronto prima di avviare il backend

### Container `server` – Node.js / Express
- Build multi-stage: prima installa solo le dipendenze di produzione, poi copia il codice
- Gira come utente non-root (`appuser`) per sicurezza
- Porta 5000 esposta solo internamente alla rete Docker (non all'host)
- Health check su `/health`

### Container `client` – Nginx + React
- Build multi-stage: Node 18 compila il frontend con Vite, Nginx serve i file statici
- Nginx fa da **reverse proxy** per le chiamate `/api/*` verso il backend
- L'unica porta esposta all'host è `8080` (configurabile con `APP_PORT`)

---

## 🚀 Avvio Rapido (Docker Desktop)

### Prerequisiti
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installato e avviato

### 1. Clona il repository
```bash
git clone <repository-url>
cd Applicazioni-web-mobile--Modulo-2-
```

### 2. Crea il file `.env`
```bash
cp .env.example .env
# Modifica i valori se necessario (in particolare JWT_SECRET e JWT_REFRESH_SECRET)
```

### 3. Avvia con Docker Compose
```bash
docker compose up --build
```

L'applicazione sarà disponibile su:
- **Frontend**: http://localhost:8080
- **API**: http://localhost:8080/api
- **Health check**: http://localhost:8080/health

### Accesso da un altro dispositivo sulla stessa rete
Trova l'IP della tua macchina (es. `192.168.1.100`) e apri:
```
http://192.168.1.100:8080
```

### Comandi utili Docker
```bash
# Avvia in background
docker compose up -d --build

# Ferma i container
docker compose down

# Ferma e rimuovi i dati (ATTENZIONE: cancella il database)
docker compose down -v

# Visualizza i log
docker compose logs -f

# Log solo del backend
docker compose logs -f server

# Stato dei container
docker compose ps
```

---

## 💻 Avvio Sviluppo Locale (senza Docker)

### Prerequisiti
- Node.js 18+
- PostgreSQL (oppure usa `DB_SYNC=true` con un'istanza locale)

### Backend
```bash
cd server
npm install
cp .env.example .env
# Modifica .env con le credenziali del tuo PostgreSQL locale
npm run dev
# → http://localhost:5000
```

### Frontend
```bash
cd client
npm install
# Crea .env con l'URL dell'API
echo "VITE_API_URL=http://localhost:5000/api" > .env
npm run dev
# → http://localhost:5173
```

---

## ⚙️ Pipeline CI/CD

### CI – Continuous Integration (`.github/workflows/ci.yml`)

Viene eseguita automaticamente su ogni **push** e **pull request** verso `main`/`develop`.

```
┌─────────────────┐    ┌──────────────────┐    ┌───────────────────┐
│  backend-test   │    │  frontend-build  │    │   docker-build    │
│                 │    │                  │    │   (dopo CI pass)  │
│ npm ci          │    │ npm ci           │    │                   │
│ npm test        │    │ npm run lint     │    │ Build server img  │
│ (Jest coverage) │    │ npm run build    │    │ Build client img  │
│                 │    │                  │    │ (no push, solo    │
│ Artefatto:      │    │ Artefatto:       │    │  verifica build)  │
│ coverage/       │    │ dist/            │    │                   │
└─────────────────┘    └──────────────────┘    └───────────────────┘
```

**Jobs:**
1. **`backend-test`**: installa dipendenze, esegue i test Jest con coverage report
2. **`frontend-build`**: installa dipendenze, linting ESLint, build produzione Vite
3. **`docker-build`**: build delle immagini Docker (senza push, solo verifica integrità)

### CD – Continuous Deployment (`.github/workflows/cd.yml`)

Viene eseguita su push a `main`/`master` o su tag di release (`v*.*.*`).

**Cosa fa:**
1. Login al **GitHub Container Registry** (`ghcr.io`) con il token automatico `GITHUB_TOKEN`
2. Build e push dell'immagine `jbudget-server` con tag automatici (branch, semver, sha)
3. Build e push dell'immagine `jbudget-client` con tag automatici
4. (Opzionale, commentato) Deploy SSH su server di produzione

**Tag generati automaticamente:**
- `ghcr.io/<owner>/jbudget-server:main` → branch corrente
- `ghcr.io/<owner>/jbudget-server:1.2.3` → versione semver (da git tag)
- `ghcr.io/<owner>/jbudget-server:sha-abc1234` → commit hash

---

## 🧪 Test Automatici

I test si trovano in `server/tests/` e usano **Jest** + **Supertest** con database **SQLite in-memory** (nessuna configurazione esterna necessaria).

### Esecuzione
```bash
cd server
npm test                    # Esegui tutti i test
npm test -- --coverage      # Con report di copertura
npm test -- --watch         # Watch mode (sviluppo)
```

### Suite di test

#### `health.test.js`
- `GET /health` → risponde 200 con `{ status: "OK" }`
- `GET /rotta-inesistente` → risponde 404

#### `auth.test.js`
- `POST /api/auth/register` → registrazione con dati validi, email duplicata, email non valida, password corta
- `POST /api/auth/login` → login corretto, password errata, email inesistente
- `GET /api/auth/me` → token valido, senza token, token invalido

#### `transactions.test.js`
- `POST /api/transactions` → crea transazione valida, amount negativo, tipo non valido, senza auth
- `GET /api/transactions` → lista transazioni, singola per ID, ID inesistente
- `GET /api/transactions/stats` → statistiche
- `PUT /api/transactions/:id` → aggiornamento
- `DELETE /api/transactions/:id` → eliminazione, doppia eliminazione

---

## 🌐 API Endpoints

### Autenticazione
| Metodo | Endpoint | Auth | Descrizione |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Registrazione nuovo utente |
| POST | `/api/auth/login` | ❌ | Login, restituisce token JWT |
| POST | `/api/auth/refresh-token` | ❌ | Rinnova access token |
| GET | `/api/auth/me` | ✅ | Dati utente corrente |
| PUT | `/api/auth/profile` | ✅ | Aggiorna profilo |
| PUT | `/api/auth/password` | ✅ | Cambia password |
| POST | `/api/auth/logout` | ✅ | Logout (revoca token) |
| POST | `/api/auth/logout-all` | ✅ | Logout da tutti i dispositivi |
| GET | `/api/auth/sessions` | ✅ | Sessioni attive |
| DELETE | `/api/auth/account` | ✅ | Elimina account |

### Transazioni
| Metodo | Endpoint | Auth | Descrizione |
|--------|----------|------|-------------|
| GET | `/api/transactions` | ✅ | Lista transazioni (con filtri) |
| GET | `/api/transactions/stats` | ✅ | Statistiche aggregate |
| GET | `/api/transactions/:id` | ✅ | Singola transazione |
| POST | `/api/transactions` | ✅ | Crea transazione |
| PUT | `/api/transactions/:id` | ✅ | Aggiorna transazione |
| DELETE | `/api/transactions/:id` | ✅ | Elimina transazione |

### Tag
| Metodo | Endpoint | Auth | Descrizione |
|--------|----------|------|-------------|
| GET | `/api/tags` | ✅ | Lista tag utente |
| POST | `/api/tags` | ✅ | Crea tag |
| PUT | `/api/tags/:id` | ✅ | Aggiorna tag |
| DELETE | `/api/tags/:id` | ✅ | Elimina tag |

### System
| Metodo | Endpoint | Auth | Descrizione |
|--------|----------|------|-------------|
| GET | `/health` | ❌ | Health check del server |

---

## 📊 Schema Database

```sql
-- Utenti
users (id UUID PK, email UNIQUE, password, name, created_at, updated_at)

-- Transazioni
transactions (id UUID PK, user_id FK, amount DECIMAL, type ENUM[INCOME,EXPENSE],
              date DATE, description TEXT, payment_method ENUM, recurrence_type ENUM,
              created_at, updated_at)

-- Tag (categorie)
tags (id UUID PK, user_id FK, name, color, created_at, updated_at)

-- Relazione N:M transazioni-tag
transaction_tags (transaction_id FK, tag_id FK)

-- Refresh token per sessioni multiple
refresh_tokens (id PK, user_id FK, token, device_info, expires_at, created_at)
```

---

## 🔐 Variabili d'Ambiente

Copia `.env.example` in `.env` e personalizza:

| Variabile | Default | Descrizione |
|-----------|---------|-------------|
| `APP_PORT` | `8080` | Porta esposta del frontend (Docker) |
| `DB_NAME` | `jbudget` | Nome database PostgreSQL |
| `DB_USER` | `jbudget` | Utente PostgreSQL |
| `DB_PASS` | `jbudget_secret` | Password PostgreSQL |
| `DB_SSL` | _(non impostato)_ | Imposta `true` per DB cloud con TLS |
| `JWT_SECRET` | _(da cambiare!)_ | Chiave segreta per i JWT access token |
| `JWT_REFRESH_SECRET` | _(da cambiare!)_ | Chiave segreta per i JWT refresh token |
| `CORS_ORIGIN` | `*` | Origine CORS consentita |

> **IMPORTANTE**: In produzione cambia sempre `JWT_SECRET` e `JWT_REFRESH_SECRET` con stringhe casuali lunghe (almeno 32 caratteri).

---

## ☁️ Deploy su Cloud

L'applicazione è deployabile su qualsiasi cloud provider che supporti Docker.

### Opzione A – VPS generico (DigitalOcean, Hetzner, OVH, ecc.)

```bash
# Sul server remoto
git clone <repository-url> /opt/jbudget
cd /opt/jbudget
cp .env.example .env
# Modifica .env con valori di produzione
nano .env

# Avvia
docker compose up -d --build
```

Configura opzionalmente un reverse proxy (Nginx/Traefik) con SSL/TLS.

### Opzione B – Docker Hub / GitHub Container Registry

Le immagini vengono publicate automaticamente dalla pipeline CD su `ghcr.io`:

```bash
# Sul server, crea un docker-compose.yml che usa le immagini pre-buildate
version: '3.9'
services:
  server:
    image: ghcr.io/<owner>/jbudget-server:main
  client:
    image: ghcr.io/<owner>/jbudget-client:main
  db:
    image: postgres:15-alpine
```

### Opzione C – Render / Railway / Fly.io

Questi servizi riconoscono automaticamente il `Dockerfile` e il `docker-compose.yml`:
- Imposta le variabili d'ambiente nella dashboard del provider
- Collegali al repository GitHub per il deploy automatico ad ogni push

---

## 📱 Funzionalità

### Gestione Transazioni
- Aggiunta transazioni (entrate/uscite)
- Modifica e cancellazione
- Filtri per data, tipo, tag
- Ricerca testuale
- Metodo di pagamento (contante, carta, bonifico)
- Transazioni ricorrenti (giornaliera, settimanale, mensile, annuale)

### Gestione Tag
- Creazione categorie personalizzate
- Assegnazione multipla a transazioni
- Colori personalizzati

### Statistiche e Dashboard
- Bilancio totale in tempo reale
- Grafici entrate/uscite per periodo
- Distribuzione per categoria
- Trend temporali

### Multi-utente e Sicurezza
- Sistema di autenticazione JWT con refresh token rotation
- Sessioni multiple per dispositivo
- Dati privati isolati per ogni utente
- Password hashate con bcrypt

---

## 🔒 Sicurezza

- Password hashate con bcrypt (salt rounds = 10)
- JWT access token a breve durata (15 minuti)
- Refresh token rotation (ogni rinnovo genera un nuovo token)
- Revoca refresh token su logout
- HTTP security headers con Helmet
- Validazione input server-side (express-validator)
- Protezione SQL injection tramite ORM (Sequelize parametrized queries)
- Container backend gira come utente non-root

---

## 👥 Autori

- Progetto originale: JBudget JavaFX
- Versione Web/Mobile: Alessandro Mozzoni, Tommaso Ferretti, Mattia Farabollini, Alessandro Acciarresi

## 📄 Licenza

MIT License
