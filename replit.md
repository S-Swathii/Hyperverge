# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: OpenAI via Replit AI Integrations (`gpt-5.2`)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui

## Applications

### Assessment Intelligence Engine (artifacts/assessment-engine)

Full-stack web app for AI-powered assessment generation with two modes:
- **Mode A (Curriculum)**: Trainers/educators paste curriculum text, AI generates module-wise assessments with skill mapping
- **Mode B (JD)**: Recruiters paste job descriptions, AI generates role-aligned hiring assessments

Features:
- AI question generation (MCQ, SAQ, Coding, Caselet types)
- Skill coverage visualization with progress bars
- Question review interface (accept/reject/edit/delete per question)
- Bulk regeneration
- JSON export with difficulty/type distribution reports
- Real-time status polling while generating

### API Server (artifacts/api-server)

Express 5 backend with:
- `/api/assessments` — CRUD for assessments
- `/api/assessments/:id/generate` — AI generation trigger
- `/api/assessments/:id/export` — Structured export
- `/api/assessments/stats` — Dashboard stats
- `/api/questions/:id` — Question review actions

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Tables

- `assessments` — mode, title, inputText, difficulty, status, skillCoverage, extractedSkills
- `questions` — assessmentId, questionText, questionType, difficulty, skill, options, correctAnswer, explanation, reviewStatus

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
