# Node Task Manager

A simple Node.js project that demonstrates:

- Creating an HTTP server
- Handling routes
- Using Event Emitters
- Processing command-line arguments
- Running with Nodemon
- Reading/writing tasks with the `fs` module

## Project Structure

node-task-manager/

- server.js
- logger.js
- package.json
- package-lock.json
- README.md
- tasks/
  - tasks.json
- utils/
  - helpers.js

## Install

```bash
npm install
```

## Run

```bash
npm start
```

Default URL:

- http://localhost:3000

## Run with Nodemon

```bash
npm run dev
```

## Command-line Arguments

You can pass custom port and host when starting:

```bash
node server.js --port=4000 --host=127.0.0.1
```

or

```bash
node server.js --port 4000 --host 127.0.0.1
```

## Available Routes

- `GET /` - Welcome and endpoint list
- `GET /about` - Project info
- `GET /tasks` - List all tasks
- `POST /tasks` - Create a task

### Example POST body

```json
{
  "title": "Learn Node.js basics"
}
```

## Example Requests

```bash
curl http://localhost:3000/
curl http://localhost:3000/about
curl http://localhost:3000/tasks
curl -X POST http://localhost:3000/tasks -H "Content-Type: application/json" -d "{\"title\":\"Build Node project\"}"
```
