const axios = require("axios");
const store = require("./store.cjs");

const brokerCodeMap = {
  tradesmart: {
    PRCT: {
      MARKET: "MKT",
      LIMIT: "LMT",
      SL: "SL-LMT",
      "SL-M": "SL-MKT",
    },
    ACTN: {
      BUY: "B",
      SELL: "S",
    },
    PRDT: {
      MIS: "I",
      CNC: "C",
      BO: "B",
      CO: "H",
      NRML: "M",
    },
    ORST: {
      OPEN: "OPEN",
      COMPLETE: "COMPLETE",
      REJECTED: "REJECTED",
      CANCELED: "CANCELED",
      TRIGGER_PENDING: "TRIGGER PENDING",
    },
  },
};

const arrowCodeMap = {
  tradesmart: {
    ACTN: {
      B: "BUY",
      S: "SELL",
    },
    PRCT: {
      MKT: "MARKET",
      LMT: "LIMIT",
      "SL-LMT": "SL",
      "SL-MKT": "SL-M",
    },
    PRDT: {
      I: "MIS",
      C: "CNC",
      B: "BO",
      H: "CO",
      M: "NRML",
    },
    ORST: {
      OPEN: "OPEN",
      COMPLETE: "COMPLETE",
      REJECTED: "REJECTED",
      CANCELED: "CANCELED",
      TRIGGER_PENDING: "TRIGGER PENDING",
    },
  },
};

const symbols = [
  {
    arrow_exchange: "NSE",
    arrow_symbol: "NIFTY 50",
    arrow_token: "26000",
    broker_exchange: "NSE",
    broker_symbol: "NIFTY",
    broker_token: "26000",
  },
];

function api_success(data) {
  return { status: "success", data };
}

function api_error(code, message, type) {
  return {
    status: "error",
    error: {
      code,
      message,
      type,
    },
  };
}

async function query(sql, values) {
  if (sql.includes("INSERT INTO fl_broker_session_dtls")) {
    return store.createSession(values);
  }

  if (sql.includes("INSERT INTO fl_broker_clnt_dtls")) {
    return store.upsertClient(values);
  }

  throw new Error("Unsupported query in local setup.");
}

async function tsCurl(url, payload, accessToken) {
  const body = new URLSearchParams({
    jData: JSON.stringify(payload),
    jKey: accessToken,
  }).toString();

  const response = await axios.post(url, body, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    timeout: 30000,
  });

  return response.data;
}

async function getBrokerCode(brokerCode, category, value) {
  return brokerCodeMap[brokerCode]?.[category]?.[value] || value;
}

async function getArrowCode(brokerCode, category, value) {
  return arrowCodeMap[brokerCode]?.[category]?.[value] || value;
}

async function getArrowSymbol(brokerCode, brokerExchange, brokerSymbol) {
  return (
    symbols.find(
      (symbol) => symbol.broker_exchange === brokerExchange && symbol.broker_symbol === brokerSymbol
    ) || {
      arrow_exchange: brokerExchange,
      arrow_symbol: brokerSymbol,
      arrow_token: "",
    }
  );
}

function getContextSymbol({ exchange, symbol }) {
  return (
    symbols.find(
      (item) => item.arrow_exchange === exchange && item.arrow_symbol.toUpperCase() === String(symbol).toUpperCase()
    ) || null
  );
}

function buildBrokerSession(session) {
  return {
    data: {
      session_data: {
        access_token: session.access_token,
      },
    },
  };
}

module.exports = {
  api_error,
  api_success,
  buildBrokerSession,
  getArrowCode,
  getArrowSymbol,
  getBrokerCode,
  getContextSymbol,
  query,
  tsCurl,
};
