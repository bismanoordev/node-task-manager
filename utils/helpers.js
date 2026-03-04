const fs = require("fs");
const path = require("path");

const tasksFilePath = path.join(__dirname, "..", "tasks", "tasks.json");

function getTimestamp() {
  return new Date().toISOString();
}

function parseCommandLineArgs(argv) {
  const options = {
    port: 3000,
    host: "localhost",
  };

  argv.forEach((arg, index) => {
    if (arg === "--port" && argv[index + 1]) {
      const parsedPort = Number(argv[index + 1]);
      if (!Number.isNaN(parsedPort) && parsedPort > 0) {
        options.port = parsedPort;
      }
    }

    if (arg.startsWith("--port=")) {
      const parsedPort = Number(arg.split("=")[1]);
      if (!Number.isNaN(parsedPort) && parsedPort > 0) {
        options.port = parsedPort;
      }
    }

    if (arg === "--host" && argv[index + 1]) {
      options.host = argv[index + 1];
    }

    if (arg.startsWith("--host=")) {
      options.host = arg.split("=")[1];
    }
  });

  return options;
}

function ensureTasksFile() {
  if (!fs.existsSync(tasksFilePath)) {
    fs.mkdirSync(path.dirname(tasksFilePath), { recursive: true });
    fs.writeFileSync(tasksFilePath, "[]", "utf-8");
  }
}

function readTasks() {
  ensureTasksFile();
  const raw = fs.readFileSync(tasksFilePath, "utf-8");

  try {
    const tasks = JSON.parse(raw);
    return Array.isArray(tasks) ? tasks : [];
  } catch (error) {
    return [];
  }
}

function writeTasks(tasks) {
  ensureTasksFile();
  fs.writeFileSync(tasksFilePath, JSON.stringify(tasks, null, 2), "utf-8");
}

module.exports = {
  getTimestamp,
  parseCommandLineArgs,
  readTasks,
  writeTasks,
};
