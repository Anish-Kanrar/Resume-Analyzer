# ResumeAI — Production-Grade ATS Resume Analyzer

> Beat the ATS. Land the interview.

A full-stack SaaS-style web application that analyzes resumes against job descriptions using a deterministic, explainable ATS scoring engine — with AI-powered suggestions via Anthropic Claude.

---

## ✨ Features

| Feature | Details |
|---|---|
| 🔐 **JWT Authentication** | Secure signup/login with bcrypt password hashing |
| 📄 **PDF Parsing** | Extract and clean text from PDF resumes in memory |
| 🎯 **ATS Scoring** | Deterministic 0–100 score across 4 weighted categories |
| 🔍 **Keyword Matching** | Compare resume vs job description keywords |
| 🛠️ **Skills Detection** | 80+ tech and soft skills from a curated dictionary |
| 💡 **Actionable Suggestions** | Prioritized (high/medium/low) improvement steps |
| 📊 **Charts & Visualizations** | Score ring, breakdown bar chart, keyword doughnut |
| 🕓 **Analysis History** | Full history with pagination and search |
| 🤖 **AI Summaries** | Optional Anthropic Claude integration for narrative feedback |
| 📱 **Responsive UI** | Mobile-first with collapsible sidebar |

---

## 🏗️ Architecture

```
resume-analyzer/
├── backend/                  # Node.js + Express API
│   ├── controllers/          # Business logic
│   │   ├── auth.controller.js
│   │   ├── resume.controller.js
│   │   └── analysis.controller.js
│   ├── models/               # Mongoose schemas
│   │   ├── user.model.js
│   │   └── analysis.model.js
│   ├── routes/               # Express routers
│   ├── middleware/           # Auth, error, upload handlers
│   ├── utils/
│   │   └── atsScorer.js      # Core scoring engine
│   └── server.js
│
└── frontend/                 # React + Tailwind CSS SPA
    └── src/
        ├── pages/            # Route-level components
        │   ├── AuthPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── UploadPage.jsx
        │   ├── HistoryPage.jsx
        │   └── AnalysisDetailPage.jsx
        ├── components/
        │   ├── dashboard/Layout.jsx
        │   └── ui/ScoreRing.jsx
        ├── context/AuthContext.jsx
        └── utils/api.js
```

---

## ⚙️ ATS Scoring Engine

The scoring is **100% deterministic** — no random numbers. Every point is earned:

| Category | Weight | How Scored |
|---|---|---|
| **Keyword Match** | 40 pts | (matched keywords ÷ total job keywords) × 40 |
| **Skills Relevance** | 30 pts | (matched skills ÷ required skills) × 30 |
| **Structure Completeness** | 20 pts | Presence of key sections (summary, experience, education, skills, etc.) |
| **Action Verbs & Impact** | 10 pts | Strong verbs (5pts) + quantified achievements (3pts) + word count (2pts) |

**Score Grades:**
- 80–100 → Excellent 🟢
- 60–79 → Good 🔵
- 40–59 → Fair 🟡
- 0–39 → Needs Work 🔴

---

## 🚀 Local Development

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

### 1. Clone & Install

```bash
git clone https://github.com/your-username/resume-analyzer.git
cd resume-analyzer
npm run install:all
```

### 2. Configure Backend Environment

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/resume-analyzer
JWT_SECRET=your_super_secret_key_at_least_32_chars
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000
ANTHROPIC_API_KEY=sk-ant-...   # Optional
```

### 3. Configure Frontend Environment

```bash
cd frontend
cp .env.example .env.local
```

For local dev, the CRA proxy (`"proxy": "http://localhost:5000"` in `package.json`) handles API routing automatically — no change needed.

### 4. Run Development Servers

In the root directory:
```bash
# Run both servers concurrently
npm run dev

# Or separately:
npm run dev:backend    # Backend on :5000
npm run dev:frontend   # Frontend on :3000
```

---

## ☁️ Deployment

### Backend → Render.com

1. Push your repo to GitHub
2. Create new **Web Service** on Render
3. Set **Root Directory** to `backend`
4. **Build Command**: `npm install`
5. **Start Command**: `npm start`
6. Add environment variables in Render dashboard:
   - `MONGODB_URI` — your MongoDB Atlas connection string
   - `JWT_SECRET` — a strong random string
   - `FRONTEND_URL` — your Vercel frontend URL (after deploying frontend)
   - `ANTHROPIC_API_KEY` — optional

### Frontend → Vercel

1. Import your GitHub repo on Vercel
2. Set **Root Directory** to `frontend`
3. **Build Command**: `npm run build`
4. **Output Directory**: `build`
5. Add environment variable:
   - `REACT_APP_API_URL` = `https://your-backend.onrender.com/api`

### Database → MongoDB Atlas

1. Create free cluster at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Add your Render server IP to the **IP Access List** (or allow `0.0.0.0/0` for simplicity)
3. Create a database user
4. Copy the connection string and add it to Render as `MONGODB_URI`

---

## 🔌 API Reference

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user (protected) |

### Resumes
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/resumes/upload` | Upload PDF, returns extracted text |

### Analyses
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/analyses` | Create new ATS analysis |
| GET | `/api/analyses` | Get paginated history |
| GET | `/api/analyses/stats/overview` | Get score statistics |
| GET | `/api/analyses/:id` | Get single analysis |
| DELETE | `/api/analyses/:id` | Delete analysis |

---

## 🧰 Tech Stack

**Backend**
- Node.js + Express.js
- MongoDB + Mongoose
- JWT (jsonwebtoken) + bcryptjs
- pdf-parse for PDF extraction
- Multer for file uploads
- Helmet + express-rate-limit for security

**Frontend**
- React 18 + React Router v6
- Tailwind CSS (custom design system)
- Chart.js + react-chartjs-2
- react-dropzone
- react-hot-toast
- Lucide React icons
- Framer Motion (animation-ready)

**Deployment**
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas

---

## 🔒 Security Features

- JWT authentication with expiry
- Password hashing with bcrypt (12 rounds)
- Rate limiting on auth and API routes
- Helmet.js security headers
- CORS with allowlist
- Input validation with Joi
- PDF file type & size validation
- No sensitive data in JWT payload

---

## 📄 License

MIT License — feel free to use and modify.

---

*Built with ❤️ as a production-ready template. Deploy, customize, and ship.*
