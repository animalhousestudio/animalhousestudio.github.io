import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import os from "node:os";
import vm from "node:vm";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const scrypt = promisify(crypto.scrypt);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CASA = path.resolve(__dirname, "..");
const REPO = path.resolve(CASA, "..");
const ASSETS = path.join(REPO, "assets");
const ADMIN_DIR = __dirname;
const CREDENTIALS = path.join(ADMIN_DIR, ".credentials.json");
const VISIBILITY = path.join(CASA, "visibility.json");
const VISIBILITY_TMP = path.join(ADMIN_DIR, ".visibility-write.json");
const ROSTER = path.join(CASA, "roster.js");
const ADMIN_HTML = path.join(ADMIN_DIR, "index.html");

const HOST = "127.0.0.1";
const PORT = 4317;
const COOKIE = "casa1d_session";
const SESSION_MS = 12 * 60 * 60 * 1000;
const FAIL_DELAY_MS = 400;
const MAX_FAILS = 8;
const LOCK_MS = 60 * 1000;
const MAX_BODY = 64 * 1024;
const MAX_PASSWORD = 256;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 32;

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2"
};

const failures = new Map();
let credentials = null;
let writeQueue = Promise.resolve();

function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function sameString(a, b) {
    const left = crypto.createHash("sha256").update(String(a)).digest();
    const right = crypto.createHash("sha256").update(String(b)).digest();
    return crypto.timingSafeEqual(left, right);
}

function createPassword() {
    return crypto.randomBytes(24).toString("base64url");
}

async function hashPassword(password, salt, params) {
    return scrypt(password, salt, params.keylen, {
        N: params.N,
        r: params.r,
        p: params.p,
        maxmem: 64 * 1024 * 1024
    });
}

async function writeCredentials(password) {
    const salt = crypto.randomBytes(16);
    const params = { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, keylen: SCRYPT_KEYLEN };
    const hash = await hashPassword(password, salt, params);
    const data = {
        username: "admin",
        scrypt: {
            salt: salt.toString("hex"),
            hash: hash.toString("hex"),
            N: params.N,
            r: params.r,
            p: params.p,
            keylen: params.keylen
        },
        cookieSecret: crypto.randomBytes(32).toString("hex")
    };
    fs.writeFileSync(CREDENTIALS, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
    fs.chmodSync(CREDENTIALS, 0o600);
    return data;
}

function loadCredentials() {
    const data = JSON.parse(fs.readFileSync(CREDENTIALS, "utf8"));
    if (!data || data.username !== "admin" || !data.cookieSecret || !data.scrypt?.hash || !data.scrypt?.salt) {
        throw new Error("credentials file is incomplete; run with --reset-password");
    }
    return data;
}

function printAccess(password, reset) {
    console.log(reset ? "Casa1d admin password reset" : "Casa1d admin user created");
    console.log("  user: admin");
    console.log(`  password: ${password}`);
    console.log(`  open: http://${HOST}:${PORT}`);
    console.log("Save this password now. It will not be shown again.");
}

async function passwordMatches(password) {
    const params = credentials.scrypt;
    const actual = await hashPassword(password, Buffer.from(params.salt, "hex"), {
        N: params.N,
        r: params.r,
        p: params.p,
        keylen: params.keylen || SCRYPT_KEYLEN
    });
    const expected = Buffer.from(params.hash, "hex");
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function loadRooms() {
    const src = fs.readFileSync(ROSTER, "utf8");
    const start = src.indexOf("const ROOMS = ");
    const end = src.indexOf("const ROOM_I18N");
    if (start < 0 || end < start) throw new Error("ROOMS block not found in roster.js");
    const rooms = vm.runInNewContext(`${src.slice(start, end)}\nROOMS`, Object.create(null), { timeout: 1000 });
    if (!Array.isArray(rooms)) throw new Error("ROOMS is not an array");
    const ids = new Set();
    for (const room of rooms) {
        if (!room || typeof room.id !== "string" || !Array.isArray(room.artists)) {
            throw new Error("invalid room in roster.js");
        }
        for (const artist of room.artists) {
            if (!artist || typeof artist.id !== "string" || typeof artist.name !== "string" || ids.has(artist.id)) {
                throw new Error(`invalid artist id in roster.js: ${artist && artist.id}`);
            }
            ids.add(artist.id);
        }
    }
    return { rooms, ids };
}

function readVisibility() {
    try {
        const data = JSON.parse(fs.readFileSync(VISIBILITY, "utf8"));
        return {
            hiddenArtists: Array.isArray(data.hiddenArtists) ? data.hiddenArtists.filter((id) => typeof id === "string") : [],
            hiddenPlayers: Array.isArray(data.hiddenPlayers) ? data.hiddenPlayers.filter((id) => typeof id === "string") : []
        };
    } catch {
        return { hiddenArtists: [], hiddenPlayers: [] };
    }
}

function writeVisibility(data) {
    const run = writeQueue.then(() => {
        fs.writeFileSync(VISIBILITY_TMP, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o644 });
        fs.renameSync(VISIBILITY_TMP, VISIBILITY);
    });
    writeQueue = run.then(() => {}, () => {});
    return run;
}

function normalizeVisibility(body, known) {
    const parse = (list) => {
        if (!Array.isArray(list)) {
            const error = new Error("invalid visibility");
            error.status = 400;
            throw error;
        }
        const ids = [];
        const seen = new Set();
        for (const id of list) {
            if (typeof id !== "string" || !known.has(id)) {
                const error = new Error("unknown artist");
                error.status = 400;
                throw error;
            }
            if (seen.has(id)) continue;
            seen.add(id);
            ids.push(id);
        }
        ids.sort();
        return ids;
    };
    const hiddenArtists = parse(body.hiddenArtists);
    const hiddenPlayers = parse(body.hiddenPlayers);
    for (const id of hiddenArtists) {
        if (!hiddenPlayers.includes(id)) hiddenPlayers.push(id);
    }
    hiddenPlayers.sort();
    return { hiddenArtists, hiddenPlayers };
}

function issueSession() {
    const payload = Buffer.from(JSON.stringify({
        u: credentials.username,
        exp: Date.now() + SESSION_MS
    })).toString("base64url");
    const sig = crypto.createHmac("sha256", credentials.cookieSecret).update(payload).digest("base64url");
    return `${payload}.${sig}`;
}

function readCookie(req, name) {
    const header = req.headers.cookie || "";
    for (const part of header.split(";")) {
        const trimmed = part.trim();
        const eq = trimmed.indexOf("=");
        if (eq === -1) continue;
        if (trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
    }
    return "";
}

function readSession(req) {
    const token = readCookie(req, COOKIE);
    const dot = token.lastIndexOf(".");
    if (dot <= 0) return null;
    const payload = token.slice(0, dot);
    const sig = token.slice(dot + 1);
    const expected = crypto.createHmac("sha256", credentials.cookieSecret).update(payload).digest("base64url");
    const actual = Buffer.from(sig);
    const wanted = Buffer.from(expected);
    if (actual.length !== wanted.length || !crypto.timingSafeEqual(actual, wanted)) return null;
    try {
        const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
        if (!data || data.u !== credentials.username || typeof data.exp !== "number" || data.exp < Date.now()) return null;
        return data;
    } catch {
        return null;
    }
}

function sessionCookie(token, maxAge) {
    return `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

function clientKey(req) {
    return req.socket.remoteAddress || "local";
}

function lockedUntil(key) {
    const row = failures.get(key);
    if (!row || !row.lockedUntil) return 0;
    if (row.lockedUntil <= Date.now()) {
        failures.delete(key);
        return 0;
    }
    return row.lockedUntil;
}

function recordFailure(key) {
    const row = failures.get(key) || { count: 0, lockedUntil: 0 };
    row.count += 1;
    if (row.count >= MAX_FAILS) {
        row.lockedUntil = Date.now() + LOCK_MS;
        row.count = 0;
    }
    failures.set(key, row);
}

function sendJson(res, status, data, extra = {}) {
    const body = JSON.stringify(data);
    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        ...extra
    });
    res.end(body);
}

function sendText(res, status, text) {
    res.writeHead(status, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });
    res.end(text);
}

function hostAllowed(req) {
    const host = req.headers.host;
    return host === `${HOST}:${PORT}` || host === `localhost:${PORT}`;
}

function originAllowed(req) {
    const origin = req.headers.origin;
    return origin === `http://${HOST}:${PORT}` || origin === `http://localhost:${PORT}`;
}

function requireAuth(req, res) {
    if (!readSession(req)) {
        sendJson(res, 401, { error: "login required" });
        return false;
    }
    return true;
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY) {
                const error = new Error("body too large");
                error.status = 413;
                reject(error);
                req.destroy();
            } else {
                chunks.push(chunk);
            }
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}

async function readJson(req) {
    const text = await readBody(req);
    try {
        const data = JSON.parse(text || "{}");
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("invalid json");
        return data;
    } catch (error) {
        if (error.status) throw error;
        const invalid = new Error("invalid json");
        invalid.status = 400;
        throw invalid;
    }
}

function fileFromRoot(root, urlPath, blocked) {
    let decoded;
    try {
        decoded = decodeURIComponent(urlPath);
    } catch {
        return { status: 400 };
    }
    if (decoded.includes("\\") || decoded.includes("\0")) return { status: 400 };
    const relative = decoded.replace(/^\/+/, "");
    if (relative.split("/").some((part) => part === ".." || part.startsWith("."))) return { status: 404 };
    const rootReal = fs.realpathSync(root);
    const candidate = path.resolve(rootReal, relative);
    if (candidate !== rootReal && !candidate.startsWith(`${rootReal}${path.sep}`)) return { status: 404 };
    if (blocked && (candidate === blocked || candidate.startsWith(`${blocked}${path.sep}`))) return { status: 404 };
    let target = candidate;
    let stat;
    try {
        stat = fs.statSync(candidate);
    } catch {
        return { status: 404 };
    }
    if (stat.isDirectory()) target = path.join(candidate, "index.html");
    if (blocked && (target === blocked || target.startsWith(`${blocked}${path.sep}`))) return { status: 404 };
    let real;
    try {
        real = fs.realpathSync(target);
        stat = fs.statSync(real);
    } catch {
        return { status: 404 };
    }
    if (!stat.isFile()) return { status: 404 };
    if (real !== rootReal && !real.startsWith(`${rootReal}${path.sep}`)) return { status: 404 };
    if (blocked) {
        const blockedReal = fs.realpathSync(blocked);
        if (real === blockedReal || real.startsWith(`${blockedReal}${path.sep}`)) return { status: 404 };
    }
    return { file: real, stat };
}

function serveFile(req, res, located) {
    if (located.status) {
        sendText(res, located.status, located.status === 400 ? "Bad request" : "Not found");
        return;
    }
    const ext = path.extname(located.file).toLowerCase();
    const headers = {
        "Content-Type": MIME[ext] || "application/octet-stream",
        "Content-Length": located.stat.size,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": ext === ".html" || ext === ".js" || ext === ".json" ? "no-cache" : "public, max-age=3600"
    };
    res.writeHead(200, headers);
    if (req.method === "HEAD") {
        res.end();
        return;
    }
    fs.createReadStream(located.file).pipe(res);
}

function serveAdmin(res) {
    const html = fs.readFileSync(ADMIN_HTML);
    res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": html.length,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"
    });
    res.end(html);
}

async function login(req, res) {
    if (!originAllowed(req)) {
        sendJson(res, 403, { error: "forbidden" });
        return;
    }
    const key = clientKey(req);
    if (lockedUntil(key)) {
        await delay(FAIL_DELAY_MS);
        sendJson(res, 429, { error: "too many attempts" });
        return;
    }
    const body = await readJson(req);
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!username || !password || username.length > 64 || password.length > MAX_PASSWORD) {
        recordFailure(key);
        await delay(FAIL_DELAY_MS);
        sendJson(res, 401, { error: "invalid login" });
        return;
    }
    const passOk = await passwordMatches(password);
    const userOk = sameString(username, credentials.username);
    if (!passOk || !userOk) {
        recordFailure(key);
        await delay(FAIL_DELAY_MS);
        console.warn("login failed");
        sendJson(res, 401, { error: "invalid login" });
        return;
    }
    failures.delete(key);
    sendJson(res, 200, { ok: true, username: credentials.username }, {
        "Set-Cookie": sessionCookie(issueSession(), SESSION_MS / 1000)
    });
}

function logout(req, res) {
    if (!originAllowed(req)) {
        sendJson(res, 403, { error: "forbidden" });
        return;
    }
    sendJson(res, 200, { ok: true }, {
        "Set-Cookie": sessionCookie("", 0)
    });
}

function session(req, res) {
    const data = readSession(req);
    if (!data) {
        sendJson(res, 401, { error: "login required" });
        return;
    }
    sendJson(res, 200, { ok: true, username: data.u });
}

function roster(req, res) {
    if (!requireAuth(req, res)) return;
    const { rooms } = loadRooms();
    sendJson(res, 200, {
        rooms: rooms.map((room) => ({
            id: room.id,
            name: room.name,
            artists: room.artists.map((artist) => ({ id: artist.id, name: artist.name }))
        }))
    });
}

function getVisibility(req, res) {
    if (!requireAuth(req, res)) return;
    sendJson(res, 200, readVisibility());
}

async function postVisibility(req, res) {
    if (!originAllowed(req)) {
        sendJson(res, 403, { error: "forbidden" });
        return;
    }
    if (!requireAuth(req, res)) return;
    const body = await readJson(req);
    const { ids } = loadRooms();
    const next = normalizeVisibility(body, ids);
    await writeVisibility(next);
    sendJson(res, 200, next);
}

async function route(req, res) {
    if (!hostAllowed(req)) {
        sendText(res, 403, "Forbidden");
        return;
    }
    const url = new URL(req.url || "/", `http://${HOST}`);
    const pathname = url.pathname;

    if (pathname === "/" && req.method === "GET") {
        serveAdmin(res);
        return;
    }
    if (pathname === "/api/login" && req.method === "POST") {
        await login(req, res);
        return;
    }
    if (pathname === "/api/logout" && req.method === "POST") {
        logout(req, res);
        return;
    }
    if (pathname === "/api/session" && req.method === "GET") {
        session(req, res);
        return;
    }
    if (pathname === "/api/roster" && req.method === "GET") {
        roster(req, res);
        return;
    }
    if (pathname === "/api/visibility" && req.method === "GET") {
        getVisibility(req, res);
        return;
    }
    if (pathname === "/api/visibility" && req.method === "POST") {
        await postVisibility(req, res);
        return;
    }
    if ((pathname === "/preview" || pathname.startsWith("/preview/")) && (req.method === "GET" || req.method === "HEAD")) {
        const rest = pathname === "/preview" ? "/" : pathname.slice("/preview".length);
        serveFile(req, res, fileFromRoot(CASA, rest, ADMIN_DIR));
        return;
    }
    if (pathname.startsWith("/assets/") && (req.method === "GET" || req.method === "HEAD")) {
        serveFile(req, res, fileFromRoot(ASSETS, pathname.slice("/assets".length)));
        return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") sendJson(res, 405, { error: "method not allowed" });
    else sendText(res, 404, "Not found");
}

async function main() {
    loadRooms();
    if (!fs.existsSync(VISIBILITY)) {
        fs.writeFileSync(VISIBILITY, `${JSON.stringify({ hiddenArtists: [], hiddenPlayers: [] }, null, 2)}\n`);
    }
    const reset = process.argv.includes("--reset-password");
    const existed = fs.existsSync(CREDENTIALS);
    if (reset || !existed) {
        const password = createPassword();
        credentials = await writeCredentials(password);
        printAccess(password, reset && existed);
    } else {
        credentials = loadCredentials();
    }

    const server = http.createServer((req, res) => {
        route(req, res).catch((error) => {
            if (res.headersSent || res.writableEnded) return;
            const status = error.status || 500;
            if (status === 500) console.error(error);
            sendJson(res, status, { error: status === 500 ? "server error" : error.message });
        });
    });
    server.on("error", (error) => {
        console.error(error.code === "EADDRINUSE" ? `port ${PORT} is already in use` : error);
        process.exit(1);
    });
    server.listen(PORT, HOST, () => {
        console.log(`Casa1d admin listening on http://${HOST}:${PORT}`);
    });
}

main().catch((error) => {
    console.error(error.message || error);
    process.exit(1);
});
