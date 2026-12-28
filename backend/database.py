import sqlite3

DATABASE_NAME = "querymind.db"


def get_db_connection():
    connection = sqlite3.connect(DATABASE_NAME)
    connection.row_factory = sqlite3.Row
    return connection


def create_database():
    connection = get_db_connection()
    cursor = connection.cursor()

    # Create students table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            age INTEGER,
            course TEXT,
            marks INTEGER
        )
    """)

    # Insert sample data only if table is empty
    cursor.execute("SELECT COUNT(*) FROM students")
    count = cursor.fetchone()[0]

    if count == 0:
        students = [
            ("Rahul", 20, "Computer Engineering", 85),
            ("Priya", 21, "IT", 92),
            ("Neha", 19, "Computer Engineering", 78),
            ("Amit", 22, "IT", 65),
            ("Karan", 20, "Computer Engineering", 88),
            ("Riya", 21, "IT", 95)
        ]

        cursor.executemany("""
            INSERT INTO students (name, age, course, marks)
            VALUES (?, ?, ?, ?)
        """, students)

    connection.commit()
    connection.close()


if __name__ == "__main__":
    create_database()
    print("QueryMind database created successfully!")