## Portfolio Agent (JavaScript)

Setup backend:
- cd server
- create `.env` with values from `server/README.md`
- npm run dev

Setup frontend:
- cd client
- create `.env` with `VITE_API_URL=http://localhost:4000/api`
- npm run dev

Key features:
- Auth (register/login), profile with integrations
- Upload project -> triggers agent to sync to GitHub/Portfolio and draft LinkedIn post
- Skills add/list -> agent hook
- Dashboard shows latest projects and sync status


