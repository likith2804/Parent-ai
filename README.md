# ParentAI — AI-Powered Parent Query Assistant

An AI assistant that helps parents instantly get answers about their 
child's academic performance, attendance, risk level, and more. 


## Problem
Student Guidance Associates (SGAs) manually handle hundreds of 
repetitive parent queries. ParentAI automates this with a 
conversational AI interface.

## Tech Stack
- **Backend:** Python, Flask, Google Gemini 2.5 Flash
- **Frontend:** HTML, CSS, Vanilla JavaScript
- **Data:** JSON (student profiles)
- **AI:** Google Generative AI SDK, prompt engineering

## Features
- AI chat for parent queries (with conversation memory)
- Weighted risk detection — Low / Medium / High
- AI-generated weekly performance summaries
- Risk level explanation in plain language
- SGA dashboard with all students and risk overview

## Setup

1. Clone the repo
   git clone https://github.com/likith2804/Parent-ai

2. Install dependencies
   cd backend
   pip install -r requirements.txt

3. Add your Gemini API key
   cp .env.example .env
   # Edit .env and add your GEMINI_API_KEY

4. Run the backend
   python app.py

5. Open frontend/index.html in your browser

## API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /chat | Send a message, get AI reply |
| GET | /student/:id | Get student profile + risk |
| GET | /summary?student_id= | Get AI weekly summary |
| GET | /risk/:id | Get risk explanation |
| GET | /dashboard | SGA view — all students |
| GET | /health | Health check |

## Architecture
Parent → Frontend (JS) → Flask API → Gemini 2.5 Flash
                                   ↓
                            student_data.json

## What I would add next
- WhatsApp integration via Twilio
- Real database (PostgreSQL)
- Multi-language support for parents
- Teacher login and data entry