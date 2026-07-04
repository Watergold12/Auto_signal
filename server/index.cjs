const express = require("express");
const path = require("path");
const fs = require("fs");
const loginHandler = require("./handlers/login.cjs");
const placeOrderHandler = require("./handlers/placeOrder.cjs");
const orderbookHandler = require("./handlers/orderbook.cjs");
const base = require("./base.cjs");
const store = require("./store.cjs");

const app = express();
loadEnvFile(path.join(__dirname, "..", ".env"));
loadEnvFile(path.join(__dirname, "..", ".env.example"));

const PORT = Number(process.env.PORT || 3001);
const dashboardDataPath = path.join(__dirname, "..", "src", "data", "dashboardData.json");

const brokerMaster = {
  broker_code: "tradesmart",
  broker_api_url: process.env.BROKER_API_URL || "",
  broker_ws_url: process.env.BROKER_WS_URL || "",
  broker_api_key: process.env.BROKER_API_KEY || "",
  broker_api_secret: process.env.BROKER_API_SECRET || "",
  broker_login_url: process.env.BROKER_LOGIN_URL || "",
};

app.use(express.json());

function getRequestInfo(req) {
  return {
    ip: req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress || "127.0.0.1",
  };
}

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return;
  }

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex < 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function getSessionFromRequest(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

  if (!token) {
    return null;
  }

  return store.getSessionByArrowToken(token);
}

function requireSession(req, res, next) {
  const session = getSessionFromRequest(req);

  if (!session) {
    return res.status(401).json(base.api_error("401", "Missing or invalid session.", "E"));
  }

  req.arrowSession = session;
  next();
}

function getBrokerData(session, overrides = {}) {
  return {
    partner_code: session?.partner_code || "DEMO_PARTNER",
    clnt_code: session?.clnt_code || "DEMO_CLIENT",
    trading_account_id: session?.trading_account_id || "TRD-001",
    broker_code: session?.broker_code || brokerMaster.broker_code,
    broker_clnt_id: overrides.broker_clnt_id || session?.broker_clnt_id || "",
  };
}

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/login", async (req, res) => {
  try {
    const { brokerClientId, password, yob } = req.body || {};

    if (!brokerMaster.broker_login_url || !brokerMaster.broker_api_key || !brokerMaster.broker_api_secret) {
      return res.status(500).json(base.api_error("500", "Broker environment variables are not configured.", "E"));
    }

    const response = await loginHandler(
      getRequestInfo(req),
      brokerMaster,
      getBrokerData(null, { broker_clnt_id: brokerClientId }),
      {},
      {},
      {
        password,
        yob,
      },
      base
    );

    return res.status(response.status === "success" ? 200 : 400).json(response);
  } catch (error) {
    console.error("Login route failed:", error);
    return res
      .status(500)
      .json(base.api_error("500", error.message || "Login request failed.", "E"));
  }
});

app.get("/api/dashboard", requireSession, async (req, res) => {
  const data = JSON.parse(fs.readFileSync(dashboardDataPath, "utf8"));

  const response = {
    ...data,
    broker: {
      ...data.broker,
      status: "Active",
      name: data.broker.name,
    },
    autoTrading: {
      ...data.autoTrading,
      lastUpdated: new Date().toLocaleTimeString("en-IN"),
    },
  };

  res.json(base.api_success(response));
});

app.post("/api/orders/place", requireSession, async (req, res) => {
  const { exchange, symbol, action, product, pricetype, quantity, price, trigger_price, amo, disclosed_quantity } =
    req.body || {};

  const brokerSymbol = base.getContextSymbol({ exchange, symbol });
  if (!brokerSymbol) {
    return res.status(400).json(base.api_error("1004", "No broker symbol mapping found for this instrument.", "E"));
  }

  const response = await placeOrderHandler(
    getRequestInfo(req),
    brokerMaster,
    getBrokerData(req.arrowSession),
    base.buildBrokerSession(req.arrowSession),
    {
      broker_symbol: brokerSymbol,
    },
    {
      exchange,
      symbol,
      action,
      product,
      pricetype,
      quantity,
      price,
      trigger_price,
      amo,
      disclosed_quantity,
    },
    base
  );

  res.status(response.status === "success" ? 200 : 400).json(response);
});

app.get("/api/orders", requireSession, async (req, res) => {
  const response = await orderbookHandler(
    getRequestInfo(req),
    brokerMaster,
    getBrokerData(req.arrowSession),
    base.buildBrokerSession(req.arrowSession),
    {},
    {},
    base
  );

  res.status(response.status === "success" ? 200 : 400).json(response);
});

app.listen(PORT, () => {
  console.log(`Auto Signal API listening on http://localhost:${PORT}`);
});
