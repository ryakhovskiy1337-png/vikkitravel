# English Learning Telegram Mini App

A comprehensive Telegram Mini App for learning English with gamification features.

## Features

### Core Functionality
- **Telegram Integration**: Full integration with Telegram WebApp SDK
- **Authentication**: Automatic authentication via Telegram user data
- **Adaptive Learning**: Content adjusted to CEFR levels (A1-C1)
- **Placement Test**: Initial assessment to determine user's English level

### Learning System
- **Spaced Repetition**: SM-2 algorithm for optimal word review scheduling
- **4 Exercise Types**:
  - Multiple Choice (translation selection)
  - Word Order (sentence building)
  - Cloze Test (fill in the blank)
  - Listen & Type (audio transcription)
- **Vocabulary Database**: Words categorized by CEFR level with examples and audio

### Gamification
- **Daily Goals**: Customizable targets (5, 10, or 20 words/day)
- **Streak System**: Track consecutive days of learning
- **XP & Levels**: Earn experience points and level up
- **Achievements**: Unlock badges for milestones
- **Progress Tracking**: Visual progress bars and statistics

## Tech Stack

### Backend
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis (optional)
- **Authentication**: JWT tokens with Telegram signature verification

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Routing**: React Router v6
- **State Management**: Zustand
- **Styling**: CSS with Telegram theme variables
- **Telegram SDK**: @telegram-apps/sdk-react

## Project Structure

```
english-learning-tma/
├── backend/
│   ├── src/
│   │   ├── controllers/    # Request handlers
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── middleware/     # Auth middleware
│   │   └── main.ts         # Entry point
│   ├── prisma/
│   │   └── schema.prisma   # Database schema
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── api/            # API client
│   │   ├── store/          # State management
│   │   ├── types/          # TypeScript types
│   │   └── App.tsx         # Main app component
│   └── package.json
├── database/
│   └── schema.prisma       # Master Prisma schema
└── package.json            # Root package.json
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Telegram Bot Token

### Installation

1. **Clone the repository**
```bash
cd /workspace
```

2. **Install dependencies**
```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

3. **Configure environment variables**

Create `backend/.env` file:
```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
JWT_SECRET=your_jwt_secret_key
DATABASE_URL="postgresql://user:password@localhost:5432/english_learning"
PORT=3000
NODE_ENV=development
```

4. **Setup database**
```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

5. **Seed initial data** (optional)
```bash
npm run seed
```

### Running the Application

**Development mode:**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

**Production build:**
```bash
cd backend
npm run build
npm start

cd frontend
npm run build
```

## API Endpoints

### Authentication
- `POST /api/auth/telegram` - Authenticate with Telegram WebApp data

### User
- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `PUT /api/user/daily-goal` - Set daily goal
- `GET /api/user/stats` - Get user statistics

### Words
- `GET /api/words/review` - Get words due for review
- `GET /api/words/level/:level` - Get words by CEFR level
- `POST /api/words/:wordId/add` - Add word to learning list
- `PUT /api/words/:wordId/progress` - Update word progress (SM-2)

### Exercises
- `POST /api/exercises/start` - Start exercise session
- `POST /api/exercises/submit` - Submit exercise results
- `GET /api/exercises/history` - Get exercise history
- `POST /api/exercises/placement-test` - Generate placement test

### Achievements
- `GET /api/achievements` - Get all achievements
- `GET /api/achievements/user` - Get user's achievements
- `POST /api/achievements/:id/claim` - Claim achievement

## Telegram Bot Setup

1. Create a bot via [@BotFather](https://t.me/botfather)
2. Get your bot token
3. Set up the Mini App menu button:
   ```
   /setmenubutton
   ```
4. Configure the Web App URL to point to your frontend deployment

## Database Schema

The application uses the following main entities:
- **User**: Telegram user data, progress, streaks
- **Word**: Vocabulary with translations, examples, audio
- **UserWord**: User's progress on each word (SM-2 parameters)
- **Achievement**: Available achievements
- **UserAchievement**: Unlocked achievements
- **ExerciseSession**: History of exercise sessions
- **GrammarRule**: Grammar content by level
- **QuizQuestion**: Placement test questions

## Spaced Repetition (SM-2)

The app implements the SuperMemo 2 algorithm:
- Quality ratings: 0 (Forgot) to 4 (Very Easy)
- Ease factor adjusts based on performance
- Interval calculation: 1 day → 6 days → exponential growth
- Words never fully removed, just reviewed less frequently

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License

## Support

For issues and questions, please open an issue on GitHub.
