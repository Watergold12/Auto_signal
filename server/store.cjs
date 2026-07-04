const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "data");
const sessionsFile = path.join(dataDir, "sessions.json");
const clientsFile = path.join(dataDir, "clients.json");

function ensureStore() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  if (!fs.existsSync(sessionsFile)) {
    fs.writeFileSync(sessionsFile, "[]");
  }

  if (!fs.existsSync(clientsFile)) {
    fs.writeFileSync(clientsFile, "[]");
  }
}

function readJson(file) {
  ensureStore();
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeJson(file, data) {
  ensureStore();
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function createSession(values) {
  const sessions = readJson(sessionsFile);
  const insertId = sessions.length + 1;
  const [
    partner_code,
    clnt_code,
    trading_account_id,
    broker_code,
    broker_clnt_id,
    api_key,
    request_token,
    access_token,
    arrow_access_token,
    session_token1,
    session_token2,
    created_by,
  ] = values;

  sessions.push({
    id: insertId,
    partner_code,
    clnt_code,
    trading_account_id,
    broker_code,
    broker_clnt_id,
    api_key,
    request_token,
    access_token,
    arrow_access_token,
    session_token1,
    session_token2,
    created_by,
    created_dt: new Date().toISOString(),
  });
  writeJson(sessionsFile, sessions);
  return { insertId };
}

function upsertClient(values) {
  const clients = readJson(clientsFile);
  const [
    partner_code,
    clnt_code,
    trading_account_id,
    broker_code,
    broker_clnt_id,
    clnt_name,
    clnt_emailid,
    clnt_mobileno,
    created_by,
  ] = values;

  const existingIndex = clients.findIndex(
    (client) => client.partner_code === partner_code && client.broker_clnt_id === broker_clnt_id
  );

  const next = {
    partner_code,
    clnt_code,
    trading_account_id,
    broker_code,
    broker_clnt_id,
    clnt_name,
    clnt_emailid,
    clnt_mobileno,
    created_by,
    updated_dt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    clients[existingIndex] = { ...clients[existingIndex], ...next };
  } else {
    clients.push(next);
  }

  writeJson(clientsFile, clients);
  return { affectedRows: 1 };
}

function getSessionByArrowToken(token) {
  const sessions = readJson(sessionsFile);
  return sessions.find((session) => session.arrow_access_token === token) || null;
}

module.exports = {
  createSession,
  getSessionByArrowToken,
  upsertClient,
};
