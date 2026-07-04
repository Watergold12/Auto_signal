const fs = require("fs");
const path = require("path");

module.exports = async function (req_info_data, broker_master, broker_data, broker_session, context_data, arrow_data, base) {
  try {
    const v_baseurl = broker_master.broker_api_url || "";
    const v_access_token = broker_session.data.session_data.access_token || "";

    const v_broker_code = (broker_data.broker_code || "").toLowerCase();
    const v_broker_clnt_id = broker_data.broker_clnt_id || "";

    const v_broker_exchange = context_data.broker_symbol.broker_exchange || "";
    const v_broker_token = context_data.broker_symbol.broker_token || "";
    const v_broker_symbol = encodeURIComponent(context_data?.broker_symbol?.broker_symbol || "");

    const str = (v, d = "") => (v == null ? d : String(v));
    const upper = (v) => str(v).trim().toUpperCase();

    const exchange = upper(arrow_data.exchange || "");
    const symbol = str(arrow_data.symbol || "");
    const action = upper(arrow_data.action || "");
    const product = upper(arrow_data.product || "");
    const pricetype = upper(arrow_data.pricetype || "");
    const quantity = str(arrow_data.quantity ?? "");
    let price = str(arrow_data.price ?? "");
    const amo = upper(arrow_data.amo || "NO");
    let trigger_price = str(arrow_data.trigger_price ?? "0");
    const disclosed_quantity = str(arrow_data.disclosed_quantity ?? "0");

    if (pricetype === "MARKET") {
      price = "0";
      trigger_price = "0";
    } else if (pricetype === "LIMIT") {
      trigger_price = "0";
    }

    const v_pricetype = await base.getBrokerCode(v_broker_code, "PRCT", pricetype);
    const v_action = await base.getBrokerCode(v_broker_code, "ACTN", String(action || "").toUpperCase());
    const v_product = await base.getBrokerCode(v_broker_code, "PRDT", String(product || "").toUpperCase());

    const v_url = v_baseurl + "PlaceOrder";
    let v_InTD = {
      uid: v_broker_clnt_id,
      actid: v_broker_clnt_id,
      exch: String(v_broker_exchange || ""),
      tsym: String(v_broker_symbol || ""),
      qty: String(quantity ?? ""),
      prc: String(price || "0"),
      trgprc: String(trigger_price || "0"),
      dscqty: String(disclosed_quantity || "0"),
      prd: String(v_product || ""),
      trantype: String(v_action || ""),
      prctyp: String(v_pricetype || ""),
      ret: "DAY",
      remarks: "ARROW",
      ordersource: "API",
    };

    v_InTD = amo === "YES" ? { ...v_InTD, amo: "YES" } : v_InTD;

    const v_response = await base.tsCurl(v_url, v_InTD, v_access_token);

    const v_response_data = typeof v_response === "string" ? JSON.parse(v_response) : v_response;

    if (v_response_data && v_response_data.stat !== "Not_Ok") {
      const outTD = {
        broker: String(v_broker_code || ""),
        orderid: String(v_response_data.norenordno || ""),
      };
      return base.api_success(outTD);
    } else {
      let v_error_msg = v_response_data?.emsg || v_response_data?.Emsg || "Invalid data";
      if (v_error_msg === 'Error Occurred : 5 "no data"' || v_error_msg === "no data") v_error_msg = "You haven't placed any orders";
      v_error_msg = v_error_msg.replace(/'/g, "");
      return base.api_error("1003", v_error_msg, "E");
    }
  } catch (err) {
    console.error("Exception error :", err);
    const v_error = "Exception error :" + err;
    return base.api_error("9999", v_error, "E");
  }
};
