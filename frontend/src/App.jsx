import { useState,useEffect } from "react";
import {
  Database,
  Code2,
  Sparkles,
  Play,
  History,
  Table2,
  Settings,
  Plus,
  ChevronDown,
  Terminal,
  CheckCircle2,
  Copy,
  Zap,
  Download
} from "lucide-react";

import "./App.css";

function App() {
  const [question, setQuestion] = useState(
    "Show all students who scored more than 80 marks"
  );

  const [sql, setSql] = useState(
    "SELECT * FROM students WHERE marks > 80;"
  );

  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("Ready");
  const [activeTab, setActiveTab] = useState("Results");
  const [loading, setLoading] = useState(false);
  const [schema, setSchema] = useState([]);
  const [schemaLoading, setSchemaLoading] = useState(false);

  // Execute SQL using Flask backend
  


const runQuery = async () => {
  const currentSQL = sql.trim();

  if (!currentSQL) {
    setStatus("Please enter a SQL query");
    return;
  }

  setLoading(true);
  setStatus("Executing query...");

  try {
    const response = await fetch(
      "http://127.0.0.1:5000/api/query",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: currentSQL
        })
      }
    );

    // Read response safely
    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        "Backend returned an invalid response. Check Flask terminal."
      );
    }

    console.log("Backend response:", data);

    if (!response.ok || data.status !== "success") {
      throw new Error(
        data.message || "SQL execution failed."
      );
    }

    setResults(data.rows || []);

    setStatus(
      `Executed successfully (${data.row_count ?? 0} rows)`
    );

    setActiveTab("Results");

  } catch (error) {
    console.error("SQL Execution Error:", error);

    setResults([]);
    setStatus("Error: " + error.message);

  } finally {
    setLoading(false);
  }
};




 const generateSQL = async () => {
  if (!question.trim()) {
    setStatus("Please enter a question");
    return;
  }

  try {
    setStatus("Generating SQL...");

    const response = await fetch(
      "http://127.0.0.1:5000/api/generate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          question: question
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Generation failed");
    }

    if (!data.sql) {
      throw new Error("Gemini returned an empty SQL query");
    }

    setSql(data.sql);
    setStatus("SQL generated successfully!");

  } catch (error) {
    console.error("Generate SQL Error:", error);
    setStatus("Error: " + error.message);
  }
};


const fetchSchema = async () => {
  setSchemaLoading(true);

  try {
    const response = await fetch(
      "http://127.0.0.1:5000/api/schema"
    );

    const data = await response.json();

    if (!response.ok || data.status !== "success") {
      throw new Error(data.message || "Could not load schema");
    }

    setSchema(data.tables || []);

  } catch (error) {
    console.error("Schema Error:", error);
    setStatus("Schema Error: " + error.message);

  } finally {
    setSchemaLoading(false);
  }
};

useEffect(() => {
  fetchSchema();
}, []);

  // Copy SQL
  const copySQL = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      setStatus("SQL copied!");
    } catch {
      setStatus("Could not copy SQL");
    }
  };


  
// Download query results as CSV
const downloadCSV = () => {
  if (results.length === 0) {
    setStatus("No results available to download");
    return;
  }

  const escapeCSV = (value) => {
    const text = value === null || value === undefined
      ? ""
      : String(value);

    return `"${text.replace(/"/g, '""')}"`;
  };

  const csvContent = [
    columns.map(escapeCSV).join(","),
    ...results.map((row) =>
      columns.map((column) => escapeCSV(row[column])).join(",")
    )
  ].join("\r\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "querymind-results.csv";
  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  setStatus("CSV downloaded successfully!");
};


  // Generate table columns dynamically
  const columns = results.length > 0
    ? Object.keys(results[0])
    : [];

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">
            <Database size={23} />
          </div>
          <div>
            <h2>QueryMind</h2>
            <span>AI DATABASE STUDIO</span>
          </div>
        </div>

        <button className="new-query" onClick={() => {
          setSql("SELECT * FROM students;");
          setResults([]);
          setStatus("New query ready");
          setActiveTab("Results");
        }}>
          <Plus size={17} />
          New Query
        </button>

        <p className="menu-heading">WORKSPACE</p>

        <div className="menu-item active">
          <Code2 size={18} />
          SQL Editor
        </div>

        <div className="menu-item">
          <Database size={18} />
          Database
        </div>

        <div className="menu-item">
          <History size={18} />
          Query History
        </div>

        <div className="menu-item">
          <Table2 size={18} />
          Tables
        </div>

        <div className="sidebar-bottom">
          <div className="connection-card">
            <span className="connection-dot"></span>
            <div>
              <strong>SQLite Database</strong>
              <small>Flask API connected</small>
            </div>
          </div>

          <div className="menu-item">
            <Settings size={18} />
            Settings
          </div>
        </div>

      </aside>

      {/* Main workspace */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <span className="breadcrumb">Workspace / </span>
            <strong>SQL Editor</strong>
          </div>

          <div className="top-actions">
            <span className="version">BETA</span>
            <div className="avatar">QM</div>
          </div>
        </header>

        <section className="workspace">

          <div className="page-heading">
            <div>
              <h1>SQL Workspace</h1>
              <p>Ask questions. Generate queries. Explore your data.</p>
            </div>

            <button className="database-select">
              <Database size={16} />
              Sample Database
              <ChevronDown size={15} />
            </button>
          </div>


{/* Database Explorer */}
<section className="editor-card" style={{ padding: "20px", marginBottom: "20px" }}>

  <div style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "15px"
  }}>
    <div>
      <h3>Database Explorer</h3>
      <p style={{ fontSize: "13px", opacity: 0.7 }}>
        Explore your database tables and columns
      </p>
    </div>

    <button
      className="icon-button"
      onClick={fetchSchema}
      disabled={schemaLoading}
    >
      {schemaLoading ? "Loading..." : "Refresh"}
    </button>
  </div>

  {schema.length === 0 && !schemaLoading && (
    <p>No database tables found.</p>
  )}

  {schema.map((table) => (
    <div
      key={table.table_name}
      style={{
        padding: "15px",
        border: "1px solid #26334a",
        borderRadius: "8px",
        marginBottom: "10px"
      }}
    >
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        marginBottom: "12px"
      }}>
        <Database size={18} />
        <strong>{table.table_name}</strong>
        <span style={{ fontSize: "12px", opacity: 0.7 }}>
          {table.columns.length} columns
        </span>
      </div>

      {table.columns.map((column) => (
        <div
          key={column.name}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "8px 0",
            borderTop: "1px solid #26334a",
            fontSize: "13px"
          }}
        >
          <span>
            {column.name}

            {column.primary_key && (
              <span style={{ marginLeft: "8px", color: "#60a5fa" }}>
                PRIMARY KEY
              </span>
            )}

            {column.not_null && (
              <span style={{ marginLeft: "5px", color: "#34d399" }}>
                NOT NULL
              </span>
            )}
          </span>

          <span style={{ opacity: 0.7 }}>
            {column.type}
          </span>
        </div>
      ))}
    </div>
  ))}
</section>


          {/* AI prompt */}
          <section className="ai-card">

            <div className="section-title">
              <div className="ai-icon">
                <Sparkles size={19} />
              </div>
              <div>
                <h3>Ask QueryMind AI</h3>
                <p>Convert natural language into SQL queries</p>
              </div>
            </div>

            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Example: Show all students who scored above 80..."
            />

            <div className="prompt-footer">
             <span><Zap size={14} /> Powered by Gemini AI</span>

              <button className="generate-button" onClick={generateSQL}>
                <Sparkles size={16} />
                Generate SQL
              </button>
            </div>

          </section>

          {/* SQL editor */}
          <section className="editor-card">

            <div className="editor-header">
              <div className="editor-title">
                <Terminal size={17} />
                <strong>SQL Editor</strong>
                <span className="sql-label">SQL</span>
              </div>

              <button className="icon-button" onClick={copySQL}>
                <Copy size={15} />
                Copy
              </button>
            </div>

            <textarea
              className="sql-editor"
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              spellCheck="false"
            />

            <div className="editor-footer">
              <span>SQLite · Read-only queries</span>

              <button
                className="execute-button"
                onClick={runQuery}
                disabled={loading}
              >
                <Play size={15} fill="currentColor" />
                {loading ? "Executing..." : "Execute Query"}
              </button>
            </div>

          </section>

          {/* Results */}
          <section className="results-card">

            <div className="results-header">
              <div className="tabs">
                <button
                  className={activeTab === "Results" ? "tab active-tab" : "tab"}
                  onClick={() => setActiveTab("Results")}
                >
                  <Table2 size={15} />
                  Results
                </button>

                <button
                  className={activeTab === "History" ? "tab active-tab" : "tab"}
                  onClick={() => setActiveTab("History")}
                >
                  <History size={15} />
                  History
                </button>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
  <button
    className="icon-button"
    onClick={downloadCSV}
    disabled={results.length === 0}
  >
    <Download size={15} />
    Download CSV
  </button>

  <span className="result-status">
    <CheckCircle2 size={14} />
    {status}
  </span>
</div>
            </div>

            {activeTab === "Results" ? (
              <>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        {columns.map((column) => (
                          <th key={column}>
                            {column.toUpperCase()}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {results.map((row, index) => (
                        <tr key={index}>
                          {columns.map((column) => (
                            <td
                              key={column}
                              className={
                                column === "name" ? "student-name" : ""
                              }
                            >
                              {row[column] === null
                                ? "NULL"
                                : String(row[column])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {results.length === 0 && !loading && (
                    <p style={{ padding: "20px", textAlign: "center" }}>
                      No results to display. Execute a query to see data.
                    </p>
                  )}
                </div>

                <div className="results-footer">
                  <span>{results.length} rows displayed</span>
                  <span>Live SQLite data</span>
                </div>
              </>
            ) : (
              <div className="empty-history">
                <History size={28} />
                <p>Query history will be available soon.</p>
              </div>
            )}

          </section>

        </section>
      </main>
    </div>
  );
}

export default App;