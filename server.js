const http = require("http");
const Logger = require("./logger");
const {
  getTimestamp,
  parseCommandLineArgs,
  readTasks,
  writeTasks,
} = require("./utils/helpers");

const logger = new Logger();
const { port, host } = parseCommandLineArgs(process.argv.slice(2));

logger.on("message", (message) => {
  console.log(`[${getTimestamp()}] ${message}`);
});

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

function sendHtml(res, statusCode, html) {
  res.writeHead(statusCode, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
}

function collectRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";

    req.on("data", (chunk) => {
      body += chunk;
    });

    req.on("end", () => resolve(body));
    req.on("error", (error) => reject(error));
  });
}

function prefersHtml(req) {
  const acceptHeader = req.headers.accept || "";
  return acceptHeader.includes("text/html");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const server = http.createServer(async (req, res) => {
  logger.log(`${req.method} ${req.url}`);

  if (req.method === "GET" && req.url === "/") {
    const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Node Task Manager</title>
    <style>
      :root {
        color-scheme: dark;
        --bg-1: #0b1020;
        --bg-2: #1a1f3d;
        --bg-3: #312e81;
        --text: #f8fafc;
        --muted: #cbd5e1;
        --card: rgba(15, 23, 42, 0.75);
        --stroke: rgba(148, 163, 184, 0.25);
        --accent: #60a5fa;
        --accent-2: #a78bfa;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: Inter, Segoe UI, Arial, sans-serif;
        background: radial-gradient(circle at 20% 15%, #1d4ed822 0%, transparent 36%),
          radial-gradient(circle at 85% 30%, #a855f722 0%, transparent 34%),
          linear-gradient(135deg, var(--bg-1), var(--bg-2) 55%, var(--bg-3));
        color: var(--text);
        display: grid;
        place-items: center;
        padding: 20px;
      }
      .card {
        width: 100%;
        max-width: 920px;
        background: var(--card);
        border: 1px solid var(--stroke);
        border-radius: 22px;
        padding: 28px;
        backdrop-filter: blur(14px);
        box-shadow: 0 16px 50px rgba(0, 0, 0, 0.38);
        position: relative;
        overflow: hidden;
      }
      .card::before {
        content: "";
        position: absolute;
        inset: -120px auto auto -120px;
        width: 260px;
        height: 260px;
        border-radius: 999px;
        background: radial-gradient(circle, #60a5fa45, transparent 70%);
        pointer-events: none;
      }
      h1 {
        margin: 0;
        font-size: clamp(28px, 4vw, 40px);
        letter-spacing: 0.4px;
      }
      .subtitle {
        margin: 10px 0 0;
        color: var(--muted);
        font-size: 15px;
        line-height: 1.6;
      }
      .pill-row {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin: 18px 0 24px;
      }
      .pill {
        display: inline-block;
        padding: 7px 12px;
        border-radius: 999px;
        background: linear-gradient(135deg, #2563eb, #7c3aed);
        color: #eef2ff;
        font-size: 12px;
        border: 1px solid #93c5fd55;
      }
      .pill.secondary {
        background: rgba(148, 163, 184, 0.15);
        border-color: var(--stroke);
        color: #e2e8f0;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      ul {
        list-style: none;
        padding: 0;
        margin: 0;
      }
      li {
        padding: 0;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.12);
        font-family: Consolas, monospace;
        transition: transform 0.15s ease, border-color 0.15s ease,
          background 0.15s ease;
      }
      li a {
        display: block;
        padding: 14px;
        color: #e2e8f0;
        text-decoration: none;
      }
      li:hover {
        transform: translateY(-2px);
        border-color: #93c5fd99;
        background: rgba(37, 99, 235, 0.15);
      }
      .tips {
        margin: 0;
        padding: 16px;
        border-radius: 12px;
        background: rgba(148, 163, 184, 0.08);
        border: 1px solid var(--stroke);
      }
      .tips h3 {
        margin: 0 0 8px;
        font-size: 15px;
      }
      .tips p {
        margin: 0;
        color: var(--muted);
        line-height: 1.6;
        font-size: 14px;
      }
      .footer {
        margin-top: 18px;
        color: #94a3b8;
        font-size: 13px;
        border-top: 1px solid var(--stroke);
        padding-top: 14px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
        font-size: 12px;
        color: #bfdbfe;
        letter-spacing: 0.4px;
        text-transform: uppercase;
      }
      .dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: linear-gradient(135deg, var(--accent), var(--accent-2));
        box-shadow: 0 0 0 4px #3b82f622;
      }
      @media (max-width: 720px) {
        .card {
          padding: 20px;
          border-radius: 18px;
        }
        .grid {
          grid-template-columns: 1fr;
        }
      }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="brand"><span class="dot"></span> Node.js Core Demo</div>
      <h1>Node Task Manager</h1>
      <p class="subtitle">
        Lightweight task API showcasing HTTP server, routes, Event Emitters,
        command-line arguments, and file-based storage.
      </p>
      <div class="pill-row">
        <span class="pill">Running at http://${host}:${port}</span>
        <span class="pill secondary">Nodemon Ready</span>
      </div>
      <div class="grid">
        <ul>
          <li><a href="/">GET /</a></li>
          <li><a href="/about">GET /about</a></li>
          <li><a href="/tasks">GET /tasks</a></li>
        </ul>
        <section class="tips">
          <h3>Quick Tip</h3>
          <p>
            Open <strong>GET /tasks</strong> and use the Add Task form to create
            new tasks.
          </p>
        </section>
      </div>
      <div class="footer">Built with native Node.js modules only.</div>
    </main>
  </body>
</html>`;

    return sendHtml(res, 200, html);
  }

  if (req.method === "GET" && req.url === "/about") {
    if (prefersHtml(req)) {
      const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>About • Node Task Manager</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: Inter, Segoe UI, Arial, sans-serif;
        background: linear-gradient(135deg, #0f172a, #1e1b4b 60%, #312e81);
        color: #f8fafc;
        display: grid;
        place-items: center;
        padding: 20px;
      }
      .wrap {
        width: 100%;
        max-width: 760px;
        background: rgba(15, 23, 42, 0.82);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 20px;
        padding: 26px;
        box-shadow: 0 14px 45px rgba(0, 0, 0, 0.35);
      }
      h1 { margin: 0 0 8px; font-size: 34px; }
      p { margin: 0; color: #cbd5e1; line-height: 1.7; }
      .meta { margin-top: 16px; display: grid; gap: 10px; }
      .item {
        padding: 12px;
        border-radius: 12px;
        background: rgba(148, 163, 184, 0.12);
        border: 1px solid rgba(148, 163, 184, 0.24);
        font-family: Consolas, monospace;
      }
      .actions { margin-top: 18px; display: flex; gap: 10px; flex-wrap: wrap; }
      a {
        text-decoration: none;
        color: #e0e7ff;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(37, 99, 235, 0.2);
        padding: 9px 14px;
        border-radius: 999px;
        font-size: 13px;
      }
      a:hover { background: rgba(37, 99, 235, 0.35); }
    </style>
  </head>
  <body>
    <main class="wrap">
      <h1>About</h1>
      <p>
        This project demonstrates core Node.js concepts: HTTP server creation,
        route handling, EventEmitter-based logging, command-line arguments, and
        file-based task storage.
      </p>
      <section class="meta">
        <div class="item">App: node-task-manager</div>
        <div class="item">Runtime: Node.js</div>
        <div class="item">Dev Mode: Nodemon</div>
      </section>
      <div class="actions">
        <a href="/">Home</a>
        <a href="/tasks">Tasks</a>
      </div>
    </main>
  </body>
</html>`;

      return sendHtml(res, 200, html);
    }

    return sendJson(res, 200, {
      app: "node-task-manager",
      runtime: "Node.js",
      purpose:
        "Demonstrates HTTP server, routes, EventEmitter, CLI args, and nodemon.",
    });
  }

  if (req.method === "GET" && req.url === "/tasks") {
    const tasks = readTasks();

    if (prefersHtml(req)) {
      const taskItems = tasks.length
        ? tasks
            .map(
              (task) => `<li>
        <div class="task-row">
          <div>
            <div class="title">${escapeHtml(task.title)}</div>
            <div class="meta">ID: ${escapeHtml(task.id)} • Created: ${escapeHtml(
              task.createdAt,
            )}</div>
          </div>
          <button class="delete-btn" data-task-id="${escapeHtml(
            task.id,
          )}" type="button">Delete</button>
        </div>
      </li>`,
            )
            .join("")
        : '<li><div class="title">No tasks found</div><div class="meta">Add one using the form above.</div></li>';

      const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Tasks • Node Task Manager</title>
    <style>
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: Inter, Segoe UI, Arial, sans-serif;
        background: linear-gradient(135deg, #0b1220, #1e293b 55%, #172554);
        color: #f8fafc;
        display: flex;
        justify-content: center;   
        align-items: center;      
        padding: 20px;
      }
      .wrap {
        width: 100%;
        max-width: 920px;
        margin: 0 auto;
        background: rgba(15, 23, 42, 0.86);
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 20px;
        padding: 24px;
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
        flex-wrap: wrap;
      }
      h1 { margin: 0; font-size: 30px; }
      .badge {
        border-radius: 999px;
        border: 1px solid rgba(96, 165, 250, 0.4);
        background: rgba(37, 99, 235, 0.2);
        padding: 6px 12px;
        font-size: 12px;
      }
      .form-card {
        margin-bottom: 16px;
        padding: 14px;
        border-radius: 12px;
        background: rgba(148, 163, 184, 0.08);
        border: 1px solid rgba(148, 163, 184, 0.25);
      }
      .form-card h2 {
        margin: 0 0 10px;
        font-size: 18px;
      }
      .row {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      input[type="text"] {
        flex: 1;
        min-width: 220px;
        border-radius: 10px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(15, 23, 42, 0.8);
        color: #f8fafc;
        padding: 10px 12px;
        font-size: 14px;
      }
      input[type="text"]:focus {
        outline: none;
        border-color: #60a5fa;
      }
      button {
        border: 1px solid rgba(96, 165, 250, 0.4);
        background: linear-gradient(135deg, #2563eb, #7c3aed);
        color: #eef2ff;
        border-radius: 10px;
        padding: 10px 14px;
        font-size: 14px;
        cursor: pointer;
      }
      button:hover {
        filter: brightness(1.08);
      }
      .hint {
        margin-top: 8px;
        font-size: 12px;
        color: #cbd5e1;
      }
      ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
      li {
        padding: 14px;
        border-radius: 12px;
        background: rgba(148, 163, 184, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.25);
      }
      .task-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .title { font-size: 16px; font-weight: 600; margin-bottom: 4px; }
      .meta { font-size: 12px; color: #cbd5e1; font-family: Consolas, monospace; }
      .delete-btn {
        border: 1px solid rgba(248, 113, 113, 0.5);
        background: rgba(127, 29, 29, 0.45);
        color: #fecaca;
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 12px;
        cursor: pointer;
      }
      .delete-btn:hover {
        background: rgba(185, 28, 28, 0.55);
      }
      .actions { margin-top: 16px; display: flex; gap: 10px; flex-wrap: wrap; }
      a {
        text-decoration: none;
        color: #e0e7ff;
        border: 1px solid rgba(148, 163, 184, 0.3);
        background: rgba(99, 102, 241, 0.2);
        padding: 9px 14px;
        border-radius: 999px;
        font-size: 13px;
      }
      a:hover { background: rgba(99, 102, 241, 0.35); }
    </style>
  </head>
  <body>
    <main class="wrap">
      <div class="top">
        <h1>Tasks</h1>
        <span class="badge">Total: ${tasks.length}</span>
      </div>
      <section class="form-card" id="add-task">
        <h2>Add New Task</h2>
        <form id="task-form" class="row">
          <input id="task-title" type="text" placeholder="Enter your task title" required />
          <button type="submit">Add Task</button>
        </form>
        <div class="hint" id="form-message">Click Add Task to create and show it below.</div>
      </section>
      <ul>${taskItems}</ul>
      <div class="actions">
        <a href="/">Home</a>
        <a href="/about">About</a>
      </div>
    </main>
    <script>
      const form = document.getElementById("task-form");
      const titleInput = document.getElementById("task-title");
      const message = document.getElementById("form-message");
      const taskList = document.querySelector("ul");

      form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const title = titleInput.value.trim();
        if (!title) {
          message.textContent = "Please enter task title.";
          return;
        }

        try {
          const response = await fetch("/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            message.textContent = errorData.error || "Task add failed.";
            return;
          }

          window.location.href = "/tasks";
        } catch {
          message.textContent = "Network error. Try again.";
        }
      });

      taskList.addEventListener("click", async (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) {
          return;
        }

        if (!target.classList.contains("delete-btn")) {
          return;
        }

        const taskId = target.getAttribute("data-task-id");
        if (!taskId) {
          return;
        }

        const shouldDelete = window.confirm("Are you sure you want to delete this task?");
        if (!shouldDelete) {
          return;
        }

        try {
          const response = await fetch("/tasks/" + encodeURIComponent(taskId), {
            method: "DELETE",
          });

          if (!response.ok) {
            message.textContent = "Task delete failed.";
            return;
          }

          window.location.href = "/tasks";
        } catch {
          message.textContent = "Network error. Try again.";
        }
      });
    </script>
  </body>
</html>`;

      return sendHtml(res, 200, html);
    }

    return sendJson(res, 200, { tasks });
  }

  if (req.method === "POST" && req.url === "/tasks") {
    try {
      const rawBody = await collectRequestBody(req);
      const parsed = rawBody ? JSON.parse(rawBody) : {};

      if (
        !parsed.title ||
        typeof parsed.title !== "string" ||
        !parsed.title.trim()
      ) {
        return sendJson(res, 400, {
          error: 'Invalid payload. Provide: { "title": "Task title" }',
        });
      }

      const tasks = readTasks();
      const task = {
        id: Date.now(),
        title: parsed.title.trim(),
        completed: false,
        createdAt: getTimestamp(),
      };

      tasks.push(task);
      writeTasks(tasks);

      return sendJson(res, 201, { message: "Task created", task });
    } catch (error) {
      return sendJson(res, 400, { error: "Invalid JSON body" });
    }
  }

  if (req.method === "DELETE" && req.url.startsWith("/tasks/")) {
    const taskId = decodeURIComponent(
      req.url.split("?")[0].replace("/tasks/", ""),
    );

    if (!taskId) {
      return sendJson(res, 400, { error: "Task id is required" });
    }

    const tasks = readTasks();
    const updatedTasks = tasks.filter(
      (task) => String(task.id) !== String(taskId),
    );

    if (updatedTasks.length === tasks.length) {
      return sendJson(res, 404, { error: "Task not found" });
    }

    writeTasks(updatedTasks);
    return sendJson(res, 200, { message: "Task deleted" });
  }

  return sendJson(res, 404, { error: "Route not found" });
});

server.listen(port, host, () => {
  logger.log(`Server running at http://${host}:${port}`);
});
