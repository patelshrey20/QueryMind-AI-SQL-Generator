# QueryMind – AI SQL Generator

An AI-powered SQL assistant that converts natural-language questions into SQL queries and executes them on a database.

## Project Overview

QueryMind helps users interact with databases without needing to write SQL queries manually. Users can enter questions in simple English, generate SQL using Google's Gemini AI, execute queries, and view results through an interactive dashboard.

## Features

- **AI SQL Generation:** Convert natural-language questions into SQL queries.
- **SQL Editor:** View and edit generated SQL before execution.
- **Query Execution:** Execute read-only SQL queries.
- **Database Explorer:** View database tables and their columns.
- **Query Results:** Display database records in a structured table.
- **Error Handling:** Show understandable SQL errors and available column suggestions.
- **CSV Export:** Download query results as CSV files.
- **Read-only Security:** Prevent modification or deletion of database records through the query editor.

## Technologies Used

| Component | Technology |
|---|---|
| Frontend | React.js |
| Development Tool | Vite |
| Backend | Python Flask |
| Database | SQLite |
| AI Integration | Google Gemini API |
| Styling | CSS |
| Icons | Lucide React |

## Project Structure

```text
QueryMind/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── app.py
│   ├── database.py
│   ├── querymind.db
│   ├── .env
│   └── venv/
│
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd QueryMind
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install the required packages:

```bash
pip install flask flask-cors python-dotenv google-genai
```

Configure your Gemini API key in the backend `.env` file, using the environment variable name expected by `app.py`.

Start the backend:

```bash
python app.py
```

The Flask backend runs on:

`http://127.0.0.1:5000`

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL shown in your terminal.

## Example SQL Queries

**Show all students:**

```sql
SELECT * FROM students;
```

**Find students scoring above 80:**

```sql
SELECT * FROM students
WHERE marks > 80;
```

**Sort students by marks:**

```sql
SELECT * FROM students
ORDER BY marks DESC;
```

**Count total students:**

```sql
SELECT COUNT(*) AS total
FROM students;
```

## Security

QueryMind restricts query execution to read-only SELECT and WITH queries. SQLite's query-only mode provides an additional layer of protection against database modifications.

## Future Enhancements

- Query history and saved queries.
- Support for additional database systems.
- More advanced AI-generated SQL explanations.
- User authentication.
- Online deployment and cloud database support.

## Author

Developed as an academic and portfolio project to explore AI integration, full-stack development, database management, and SQL automation.
