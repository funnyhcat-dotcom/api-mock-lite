# api-mock-lite

Start a tiny local mock API server from a JSON file.

[![CI](https://github.com/chuzu/api-mock-lite/actions/workflows/ci.yml/badge.svg)](https://github.com/chuzu/api-mock-lite/actions/workflows/ci.yml)

## Why

Frontend developers often need fake APIs before backend endpoints are ready. `api-mock-lite` starts a simple JSON API in one command.

## Install

```bash
npm install -g api-mock-lite
```

## Usage

```bash
api-mock-lite mock.json
api-mock-lite mock.json --port 3001
api-mock-lite mock.json --host 0.0.0.0
api-mock-lite mock.json --delay 300
```

## mock.json

```json
{
  "GET /users": [
    { "id": 1, "name": "Tom" }
  ],
  "POST /login": {
    "status": 201,
    "body": { "token": "fake-token" }
  }
}
```

Then visit:

```bash
curl http://127.0.0.1:3001/users
```

## Features

- GET/POST/PUT/PATCH/DELETE route keys
- simple or advanced `{ status, headers, body }` responses
- JSON responses
- CORS enabled
- optional response delay
- zero runtime dependencies

## Demo

See [docs/DEMO.md](docs/DEMO.md) for a quick hands-on example.

## Development

```bash
npm run check
```

## License

MIT
