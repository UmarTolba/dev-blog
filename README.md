# Minimal Blog (Dev Blog)

A full-stack blog built with the **MERN** stack: a React front end (Next.js), a Node.js **Express** server, and a **MongoDB** database. Visitors read and browse articles. Registered users write, upload, edit and delete their own articles. Administrators manage every article.

Course project for **DPRG507 – Advanced Full Stack Web Development**, ESLSCA School of Computing & Digital Technology, Fall 2026.

GitHub: https://github.com/UmarTolba/dev-blog

## Objectives

- Build a clean, simple blog interface with React.
- Serve a REST API with Node.js and Express.
- Store users, login sessions and article records in MongoDB.
- Provide secure registration and login.

## Technologies

| Part | Technology |
| --- | --- |
| Front end | React 18, Next.js 14 (App Router), TypeScript, Tailwind CSS |
| Server | Node.js, Express 5, Multer (file uploads) |
| Database | MongoDB with Mongoose |
| Content | Markdown (gray-matter, remark) |

## Features

- Register, sign in and sign out. Passwords are hashed with scrypt (salted), and sessions are stored in MongoDB in an HTTP-only cookie.
- Clear error messages for a duplicate email (409), wrong email or password (401) and invalid input (400).
- Article index grouped by category, home page with latest articles, and an article page.
- Write an article in Markdown, or upload `.md` files.
- Edit and delete your own articles. Admins can edit and delete all of them.
- Admin dashboard (`/admin`) with article and account totals.
- Images (home page hero; Markdown images from `public/`) and YouTube video embeds inside articles.
- Pages: Home, Articles, Article, About, Contact, Sign in, Register, Add, Upload, Edit, Admin.

**Extra content:** user roles with an admin dashboard, Markdown file upload, YouTube video embeds, and edit/delete restricted to the article's owner.

## Folder structure

```text
dev-blog/
├── server.js              Express server: API routes + serves the React app
├── server/
│   ├── db.js              MongoDB connection (Mongoose)
│   ├── auth.js            Password hashing, users, sessions
│   ├── articleStore.js    Article create/update/delete + MongoDB index
│   ├── middleware.js      Session cookie + "must be signed in" check
│   ├── models/            User, Session, Article (Mongoose schemas)
│   └── routes/            auth.js, articles.js (Express routers)
├── app/                   React pages (Next.js App Router)
├── components/            React components (forms, header, buttons)
├── lib/                   Helpers used by the pages (articles, auth, dates)
├── articles/              Markdown article files
├── public/                Images
└── .env.example           Example environment variables
```

## API (Express)

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account and sign in |
| POST | `/api/auth/login` | Sign in |
| POST | `/api/auth/logout` | Sign out |
| POST | `/api/articles/create` | Create an article (signed in) |
| POST | `/api/articles` | Upload `.md` files (signed in, form field `files`) |
| PATCH | `/api/articles/:slug` | Edit an article (owner or admin) |
| DELETE | `/api/articles/:slug` | Delete an article (owner or admin) |

## Database (MongoDB)

| Collection | Stores |
| --- | --- |
| `users` | name, email (unique), password hash, role (`user`/`admin`) |
| `sessions` | hashed session token, user, expiry (deleted automatically when expired) |
| `articles` | path of the article's `.md` file and the user who created it |

The article text is kept in `articles/<slug>.md`, and MongoDB records each file and its author. When the server starts, it adds any `.md` files in `articles/` to MongoDB.

## Installation

Requirements: Node.js 22.13 or newer and MongoDB (local or Atlas).

1. Install MongoDB locally. On macOS:

   ```bash
   brew tap mongodb/brew
   brew install mongodb-community
   brew services start mongodb-community
   ```

   On Windows, install MongoDB Community Server from mongodb.com. Or create a free MongoDB Atlas cluster and copy its connection string.

2. Install the project:

   ```bash
   git clone https://github.com/UmarTolba/dev-blog.git
   cd dev-blog
   npm install
   ```

3. Create `.env.local` from the example and edit it:

   ```bash
   cp .env.example .env.local
   ```

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | e.g. `mongodb://127.0.0.1:27017/dev-blog` or your Atlas URI |
| `PORT` | No | Server port (default `3000`) |
| `ADMIN_EMAIL` | No | Email of the first administrator |
| `ADMIN_PASSWORD` | No | Admin password, at least 12 characters |
| `CONTACT_EMAIL` | No | Email shown on the Contact page |

The admin account is created (or updated) the first time someone signs in or registers. New registrations always get the `user` role. Never commit `.env.local`.

## Running

The Express server serves both the API and the React front end on one port, so a single command starts everything.

Development:

```bash
npm run dev
```

Production:

```bash
npm run build
npm start
```

Open http://localhost:3000.

## Writing articles

Use **Add an article** to write Markdown with a title, category and date (`DD-MM-YYYY`). Use **Upload an article** for existing `.md` files, whose front matter must include `title`, `category` and `date`:

```yaml
---
title: "A sample article"
category: "notes"
date: "15-11-2026"
---

# Article text
```

Put a YouTube link in double brackets, e.g. `[[https://youtu.be/VIDEO_ID]]`, to embed a video. For images, place the file in `public/` and use `![alt](/file.jpg)`.

## Team members

Contributions below are taken from the Git history. Fill in the IDs and add any member who is missing.

| ID | Name | Contribution |
| --- | --- | --- |
| _[ID]_ | Umar Tolba (UmarTolba) | Project setup (Next.js, Markdown articles, upload page); accounts, login/registration, roles, admin dashboard, article create/edit/delete, README |
| _[ID]_ | kil4nii | Styling and design system: Tailwind theme, colors, fonts (`globals.css`, `tailwind.config.ts`), article and upload page layouts |
| _[ID]_ | Youssef Selim | Home, Articles, About and Contact pages; Express server and MongoDB integration (`rubric-completion` branch) |
| _[ID]_ | _[Name]_ | _[Contribution]_ |
