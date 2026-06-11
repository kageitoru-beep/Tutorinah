# Tutorinah Backend

FastAPI backend for the Tutorinah app using PostgreSQL and SQLAlchemy.

## Setup

1. Create and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   source .venv/Scripts/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy the environment example:
   ```bash
   copy .env.example .env
   ```
4. Update `.env` with your PostgreSQL credentials.
5. Run the application:
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

## Endpoints

- `POST /auth/google` - login with Google ID token
- `GET /posts` - list published posts
- `GET /posts/{post_id}` - single post detail
- `POST /posts` - create a new post (authenticated)

## Notes

This backend uses Google ID token verification to support Google-only login flows. You can wire the front-end to send the `id_token` from the Google Sign-In client.
