#!/usr/bin/env node
const http = require('node:http');
const fs = require('node:fs');
const { URL } = require('node:url');

const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);

function parseArgs(argv) {
  const opts = { file: 'mock.json', port: 3001, host: '127.0.0.1', delay: 0, help: false, version: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--version' || arg === '-v') opts.version = true;
    else if (arg === '--port' || arg === '-p') opts.port = parsePort(requireValue(argv, ++i, '--port'));
    else if (arg.startsWith('--port=')) opts.port = parsePort(arg.slice('--port='.length));
    else if (arg === '--host') opts.host = requireValue(argv, ++i, '--host');
    else if (arg.startsWith('--host=')) opts.host = arg.slice('--host='.length);
    else if (arg === '--delay') opts.delay = parseDelay(requireValue(argv, ++i, '--delay'));
    else if (arg.startsWith('--delay=')) opts.delay = parseDelay(arg.slice('--delay='.length));
    else if (!arg.startsWith('-')) opts.file = arg;
    else throw new Error(`Unknown option: ${arg}`);
  }
  return opts;
}

function requireValue(argv, index, flag) {
  const value = argv[index];
  if (!value || value.startsWith('--')) throw new Error(`${flag} requires a value.`);
  return value;
}

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Invalid port: ${value}`);
  return port;
}

function parseDelay(value) {
  const delay = Number(value);
  if (!Number.isInteger(delay) || delay < 0) throw new Error(`Invalid delay: ${value}`);
  return delay;
}

function help() {
  return `api-mock-lite\n\nStart a tiny mock API server from JSON.\n\nUsage:\n  api-mock-lite mock.json [--port 3001] [--host 127.0.0.1] [--delay 0]\n`;
}

function load(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw);
  const routes = {};
  for (const [key, value] of Object.entries(data)) {
    const match = key.match(/^(GET|POST|PUT|PATCH|DELETE)\s+(.+)$/i);
    if (!match) throw new Error(`Invalid route key: ${key}`);
    const method = match[1].toUpperCase();
    const routePath = match[2];
    if (!METHODS.has(method) || !routePath.startsWith('/')) throw new Error(`Invalid route key: ${key}`);
    routes[`${method} ${routePath}`] = normalizeRouteValue(value);
  }
  return routes;
}

function normalizeRouteValue(value) {
  if (value && typeof value === 'object' && !Array.isArray(value) && ('body' in value || 'status' in value || 'headers' in value)) {
    return { status: value.status || 200, headers: value.headers || {}, body: 'body' in value ? value.body : {} };
  }
  return { status: 200, headers: {}, body: value };
}

function sendJson(res, status, body, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body, null, 2));
}

function createServer(routes, options = {}) {
  return http.createServer((req, res) => {
    const requestUrl = new URL(req.url, 'http://localhost');
    const key = `${req.method} ${requestUrl.pathname}`;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');
    res.setHeader('Access-Control-Allow-Methods', [...METHODS, 'OPTIONS'].join(', '));
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    const route = routes[key];
    const reply = () => {
      if (!route) return sendJson(res, 404, { error: 'Not Found', route: key });
      return sendJson(res, route.status, route.body, route.headers);
    };
    if (options.delay) setTimeout(reply, options.delay);
    else reply();
  });
}

function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) { console.log(help()); return 0; }
  if (opts.version) { console.log(require('../package.json').version); return 0; }
  const routes = load(opts.file);
  const server = createServer(routes, { delay: opts.delay });
  server.listen(opts.port, opts.host, () => console.log(`api-mock-lite listening at http://${opts.host}:${opts.port} with ${Object.keys(routes).length} route(s)`));
  return server;
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(`Error: ${error.message}`); process.exitCode = 1; }
}

module.exports = { parseArgs, parsePort, parseDelay, load, normalizeRouteValue, createServer, main };
