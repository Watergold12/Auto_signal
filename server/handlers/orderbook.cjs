const fs = require("fs");
const path = require("path");

module.exports = async function (req_info_data, broker_master, broker_data, broker_session, context_data, arrow_data, base) {
  try {
    const v_baseurl = broker_master.broker_api_url || "";
    const v_access_token = broker_session.data.session_data.access_token || "";

    const v_fl_clnt_id = broker_data.fl_clnt_id || "";
    const v_broker_code = (broker_data.broker_code || "").toLowerCase();
    const v_broker_clnt_id = broker_data.broker_clnt_id || "";

    const v_url = v_baseurl + "OrderBook";
    const v_InTD = {
      uid: v_broker_clnt_id,
      actid: v_broker_clnt_id,
    };

    const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const int = (v, d = 0) => {
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : d;
    };
    const str = (v, d = "") => (v == null ? d : String(v));

    const trimTime = (t) => (t ? String(t).substring(0, 8) : "");

    const v_response = await base.tsCurl(v_url, v_InTD, v_access_token);

    const v_response_data = typeof v_response === "string" ? JSON.parse(v_response) : v_response;

    if (v_response_data && v_response_data.stat !== "Not_Ok") {
      if (Array.isArray(v_response_data) && v_response_data.length > 0) {
        const outTD = [];
        for (let v of v_response_data) {
          const v_exch = str(v.exch);
          const v_token = str(v.token);
          const v_tsym = str(v.tsym);
          const v_prd = str(v.prd);
          const v_prctyp = str(v.prctyp);
          const v_Ret = str(v.ret);
          const v_prc = num(v.prc, 0.0);
          const v_trgprc = num(v.trgprc, 0.0);
          const v_qty = int(v.qty, 0);
          const v_disclosed_quantity = int(v.dscqty, 0);
          const v_trantype = str(v.trantype);
          const v_avgprc = num(v.avgprc ?? v.rprc, 0.0);
          const v_fillshares = int(v.fillshares, 0);
          const v_remarks = str(v.remarks);
          const v_exchordid = str(v.exchordid);
          const v_snonum = str(v.snonum);
          const v_norenordno = str(v.norenordno);
          const v_orderentrytime = trimTime(v.norentm);
          const v_exchconfrmtime = trimTime(v.exch_tm);
          const v_status = str(v.status);
          const v_ordvaldate = str(v.ordvaldate);
          const v_rejreason = str(v.rejreason);
          const v_lot_size = int(v.ls, 1);
          const v_tick_size = num(v.ti, 0.05);

          const a = await base.getArrowSymbol(v_broker_code, v_exch, v_tsym);
          const v_arrow_exchange = str(a.arrow_exchange);
          const v_arrow_symbol = str(a.arrow_symbol);
          const v_arrow_token = str(a.arrow_token);

          const ws_msg = { exchange: v_exch, token: v_token };

          const action = await base.getArrowCode(v_broker_code, "ACTN", v_trantype);
          const pricetype = await base.getArrowCode(v_broker_code, "PRCT", v_prctyp);
          const product = await base.getArrowCode(v_broker_code, "PRDT", v_prd);
          const status = await base.getArrowCode(v_broker_code, "ORST", v_status);

          outTD.push({
            exchange: v_arrow_exchange,
            token: v_arrow_token,
            symbol: v_arrow_symbol,
            product: str(product),
            pricetype: str(pricetype),
            ret: v_Ret,
            price: Number(v_prc),
            trigger_price: Number(v_trgprc),
            quantity: Number(v_qty),
            disclosed_quantity: Number(v_disclosed_quantity),
            action: str(action),
            avgprc: Number(v_avgprc),
            fillshares: Number(v_fillshares),
            remarks: v_remarks,
            exchordid: v_exchordid,
            parentorderid: v_snonum,
            order_id: v_norenordno,
            orderentrytime: v_orderentrytime,
            exchconfrmtime: v_exchconfrmtime,
            status: str(status),
            ordvaldate: v_ordvaldate,
            rejreason: v_rejreason,
            broker_exchange: v_exch,
            broker_token: v_token,
            tick_size: Number(v_tick_size),
            lot_size: Number(v_lot_size),
            ws_msg,
          });
        }
        outTD.sort((a, b) => String(b.orderentrytime).localeCompare(String(a.orderentrytime)));
        return base.api_success(outTD);
      } else {
        const v_error_msg = "You haven't placed any orders";
        return base.api_error("1001", v_error_msg, "E");
      }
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
