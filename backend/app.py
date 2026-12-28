
from flask import Flask, jsonify, request
from flask_cors import CORS
from database import create_database, get_db_connection
from dotenv import load_dotenv
from google import genai
import os
import re
import sqlite3

# Load environment variables
load_dotenv()

# Initialize Flask
app = Flask(__name__)
CORS(app)

# Create database if it does not exist
create_database()


# ----------------------------------
# Helper: Validate read-only SQL
# ----------------------------------

def is_read_only_query(sql):

    if not sql or not sql.strip():
        return False

    clean_sql = re.sub(
        r"^(?:\s|--[^\n]*(?:\n|$)|/\*.*?\*/)*",
        "",
        sql,
        flags=re.DOTALL
    )

    return bool(
        re.match(r"^(SELECT|WITH)\b", clean_sql, re.IGNORECASE)
    )


# ----------------------------------
# Helper: Friendly SQL error messages
# ----------------------------------

def get_friendly_error(error):

    error_message = str(error).lower()

    if "no such table" in error_message:
        return "Table does not exist. Please check the table name."

    elif "no such column" in error_message:
        return "Column does not exist. Please check the column name."

    elif "syntax error" in error_message:
        return "Invalid SQL syntax. Please check your query."

    elif "database is locked" in error_message:
        return "Database is busy. Please try again."

    elif "only one statement" in error_message:
        return "Please execute only one SQL statement at a time."

    elif "readonly" in error_message:
        return "Only read-only SQL queries are allowed."

    else:
        return "Unable to execute this query. Please check your SQL statement."



def get_column_suggestions(connection, sql_query, error):
    """
    Return available columns when a query contains
    an invalid column name.
    """
    if "no such column" not in str(error).lower():
        return ""

    # Find the table used after FROM or JOIN
    table_match = re.search(
        r'\b(?:FROM|JOIN)\s+["`]?([A-Za-z_][A-Za-z0-9_]*)',
        sql_query,
        re.IGNORECASE
    )

    if not table_match:
        return ""

    table_name = table_match.group(1)

    try:
        cursor = connection.cursor()

        safe_table_name = table_name.replace('"', '""')
        cursor.execute(f'PRAGMA table_info("{safe_table_name}")')

        columns = [row["name"] for row in cursor.fetchall()]

        if columns:
            return (
                f" Available columns in {table_name}: "
                + ", ".join(columns)
            )

    except sqlite3.Error:
        pass

    return ""

# ----------------------------------
# Home route
# ----------------------------------

@app.route("/")
def home():
    return jsonify({
        "message": "Welcome to QueryMind API!",
        "status": "Backend is running successfully"
    })


# ----------------------------------
# Health route
# ----------------------------------

@app.route("/api/health")
def health():
    return jsonify({
        "status": "success",
        "message": "QueryMind backend is healthy"
    })



# ----------------------------------
# Database Schema API
# ----------------------------------

@app.route("/api/schema", methods=["GET"])
def get_database_schema():

    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Get all database tables
        cursor.execute("""
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
            ORDER BY name
        """)

        tables = cursor.fetchall()
        schema = []

        for table in tables:

            table_name = table["name"]

            # Get columns of each table
            safe_name = table_name.replace('"', '""')

            cursor.execute(
                f'PRAGMA table_info("{safe_name}")'
            )

            columns = cursor.fetchall()

            column_details = []

            for column in columns:
                column_details.append({
                    "name": column["name"],
                    "type": column["type"],
                    "primary_key": bool(column["pk"]),
                    "not_null": bool(column["notnull"])
                })

            schema.append({
                "table_name": table_name,
                "columns": column_details
            })

        return jsonify({
            "status": "success",
            "tables": schema,
            "table_count": len(schema)
        })

    except sqlite3.Error:
        return jsonify({
            "status": "error",
            "message": "Unable to retrieve database schema."
        }), 500

    finally:
        if connection:
            connection.close()

# ----------------------------------
# Get all students
# ----------------------------------

@app.route("/api/students", methods=["GET"])
def get_students():

    connection = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("SELECT * FROM students")

        students = [
            dict(row) for row in cursor.fetchall()
        ]

        return jsonify({
            "status": "success",
            "data": students
        })

    except sqlite3.Error:
        return jsonify({
            "status": "error",
            "message": "Unable to retrieve student records."
        }), 500

    finally:
        if connection:
            connection.close()


# ----------------------------------
# Execute SQL query
# ----------------------------------


@app.route("/api/query", methods=["POST"])
def execute_query():

    data = request.get_json(silent=True) or {}
    sql_query = data.get("query", "")

    if not isinstance(sql_query, str) or not sql_query.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter a SQL query."
        }), 400

    sql_query = sql_query.strip()
    print("QUERY RECEIVED BY BACKEND:", repr(sql_query))

    if not is_read_only_query(sql_query):
        return jsonify({
            "status": "error",
            "message": "Only SELECT and read-only WITH queries are allowed."
        }), 400

    connection = None

    try:
        connection = get_db_connection()

        # Enforce read-only execution
        connection.execute("PRAGMA query_only = ON")

        cursor = connection.cursor()
        cursor.execute(sql_query)

        results = [
            dict(row) for row in cursor.fetchall()
        ]

        return jsonify({
            "status": "success",
            "rows": results,
            "row_count": len(results)
        })

    except sqlite3.Error as error:

        message = get_friendly_error(error)

        # Add available column suggestions
        message += get_column_suggestions(
            connection, sql_query, error
        ) if connection else ""

        return jsonify({
            "status": "error",
            "message": message
        }), 400

    except Exception as error:
        print("QUERY ERROR:", error)

        return jsonify({
            "status": "error",
            "message": "An unexpected error occurred while executing your query."
        }), 500

    finally:
        if connection:
            connection.close()



# ----------------------------------
# Generate SQL using Gemini AI
# ----------------------------------

@app.route("/api/generate", methods=["POST"])
def generate_sql():

    data = request.get_json(silent=True) or {}
    question = data.get("question", "")

    if not isinstance(question, str) or not question.strip():
        return jsonify({
            "status": "error",
            "message": "Please enter a question."
        }), 400

    question = question.strip()

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        return jsonify({
            "status": "error",
            "message": "Gemini API key not found. Check your .env file."
        }), 500

    connection = None

    try:
        # Read database structure
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute("""
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
        """)

        tables = cursor.fetchall()
        schema = []

        for table in tables:

            table_name = table["name"]

            cursor.execute(
                f'PRAGMA table_info("{table_name}")'
            )

            columns = cursor.fetchall()

            column_names = [
                column["name"] for column in columns
            ]

            schema.append(
                f"Table: {table_name}\n"
                f"Columns: {', '.join(column_names)}"
            )

        database_schema = "\n\n".join(schema)

        connection.close()
        connection = None

        # Connect to Gemini
        client = genai.Client(api_key=api_key)

        prompt = f"""
You are an expert SQLite SQL query generator.

DATABASE STRUCTURE:
{database_schema}

USER QUESTION:
{question}

RULES:
1. Generate only one valid SQLite SELECT query.
2. You may use a read-only WITH clause if needed.
3. Use only the tables and columns provided.
4. Never generate INSERT, UPDATE, DELETE, DROP,
   ALTER, CREATE, REPLACE or other modifying commands.
5. Never generate multiple SQL statements.
6. Do not include explanations or Markdown.
7. Return only the SQL query.
"""

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=prompt
        )

        generated_sql = (response.text or "").strip()

        # Remove Markdown code fences
        generated_sql = re.sub(
            r"^```(?:sql)?\s*|\s*```$",
            "",
            generated_sql,
            flags=re.IGNORECASE
        ).strip()

        if not is_read_only_query(generated_sql):
            return jsonify({
                "status": "error",
                "message": "Gemini did not generate a valid read-only SQL query. Please try again."
            }), 502

        return jsonify({
            "status": "success",
            "sql": generated_sql
        })

    except Exception:
        return jsonify({
            "status": "error",
            "message": "Unable to generate SQL right now. Please try again later."
        }), 500

    finally:
        if connection:
            connection.close()


# ----------------------------------
# Run Flask server
# ----------------------------------

if __name__ == "__main__":
    app.run(
        debug=True,
        port=5000
    )
