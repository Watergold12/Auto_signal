const axios = require("axios");
const crypto = require("crypto");

module.exports = async function (
  req_info_data,
  broker_master,
  broker_data,
  broker_session,
  context_data,
  arrow_data,
  base
) {
  try {
    const v_partner_code = broker_data.partner_code;
    const v_clnt_code = broker_data.clnt_code;
    const v_trading_account_id = broker_data.trading_account_id;
    const v_broker_code = broker_data.broker_code;
    const v_broker_clnt_id = broker_data.broker_clnt_id || "";

    const v_broker_api_url = broker_master.broker_api_url;
    const v_broker_ws_url = broker_master.broker_ws_url;
    const v_broker_api_key = broker_master.broker_api_key;
    const v_broker_api_secret = broker_master.broker_api_secret;
    const v_remote_addr = req_info_data.ip;
    const v_broker_login_url = broker_master.broker_login_url;

    const v_password = arrow_data.password || "";
    const v_yob = arrow_data.yob || "";

    if (!v_broker_clnt_id) return base.api_error("1000", "Invalid Client ID", "E");
    if (!v_password) return base.api_error("1001", "Invalid MPIN", "E");
    if (!v_yob) return base.api_error("1002", "Invalid TOTP", "E");

    const v_url = v_broker_login_url + "QuickAuth";

    const v_hpassword = crypto.createHash("sha256").update(v_password).digest("hex");
    const v_happkey = crypto
      .createHash("sha256")
      .update(`${v_broker_clnt_id}|${v_broker_api_key}`)
      .digest("hex");

    const payload = {
      apkversion: "1.0.0",
      uid: v_broker_clnt_id,
      pwd: v_hpassword,
      factor2: v_yob,
      vc: v_broker_api_secret,
      appkey: v_happkey,
      imei: "",
      ipaddr: v_remote_addr,
      source: "API",
    };

    const v_InTD = "jData=" + JSON.stringify(payload);

    const v_response = await axios.post(v_url, v_InTD, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      timeout: 30000,
    });

    const v_res = v_response.data;

    if (v_res && v_res.stat !== "Not_Ok") {
      const v_token_1 = v_res.susertoken || "";
      const v_token_2 = v_res.susertoken || "";
      const v_clnt_name = v_res.uname || "";
      const v_email_id = null;
      const v_phone = null;
      const v_sid = v_res.sid || "";

      const v_arrow_access_token = crypto.randomBytes(32).toString("hex");

      const v_sql_session = `
        INSERT INTO fl_broker_session_dtls
        (partner_code, clnt_code, trading_account_id, broker_code, broker_clnt_id,
        session_date, api_key, request_token, access_token, arrow_access_token,
        session_token1, session_token2, \`timestamp\`, created_by, created_dt)
        VALUES (?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, ?, ?, 0, ?, NOW())
      `;

      const v_result_insert_session = await base.query(v_sql_session, [
        v_partner_code,
        v_clnt_code,
        v_trading_account_id,
        v_broker_code,
        v_broker_clnt_id,

        v_broker_api_key,
        v_token_1,
        v_token_2,
        v_arrow_access_token,
        v_sid,
        v_token_2,

        v_clnt_code,
      ]);

      const v_login_session_id = v_result_insert_session.insertId;

      const v_sql_client = `
        INSERT INTO fl_broker_clnt_dtls
        (
            partner_code, clnt_code, trading_account_id, broker_code, broker_clnt_id,
            clnt_name, clnt_emailid, clnt_mobileno,
            clnt_registered_dt, clnt_lastlogin_dt, timestamp,
            created_by, created_dt
        )
        VALUES (?, ?, ?, ?, ?,
        ?, ?, ?, NOW(), NOW(),
        0, ?, NOW())
        ON DUPLICATE KEY UPDATE
        clnt_name = ?,
        clnt_emailid = ?,
        clnt_mobileno = ?,
        clnt_lastlogin_dt = NOW(),
        modified_by = ?,
        modified_dt = NOW()
        `;

      const v_values_client = [
        v_partner_code,
        v_clnt_code,
        v_trading_account_id,
        v_broker_code,
        v_broker_clnt_id,

        v_clnt_name,
        v_email_id,
        v_phone,
        v_clnt_code,

        v_clnt_name,
        v_email_id,
        v_phone,
        v_clnt_code,
      ];

      await base.query(v_sql_client, v_values_client);

      const v_outTD = {
        partner_code: v_partner_code,
        clnt_code: v_clnt_code,
        trading_account_id: v_trading_account_id,
        broker_code: v_broker_code,
        broker_clnt_id: v_broker_clnt_id,
        login_session_id: v_login_session_id,
        clnt_name: v_clnt_name,
        access_token: v_arrow_access_token,
        ws: {
          url: v_broker_ws_url,
          token: v_token_2,
        },
      };

      return base.api_success(v_outTD);
    } else {
      let msg = v_res?.emsg || "Invalid data";
      msg = msg.replace(/'/g, "");
      return base.api_error("1000", msg, "E");
    }
  } catch (err) {
    if (err.response) {
      console.error("API ERROR:", err.response.data);
      return base.api_error("9999", err.response.data?.emsg || JSON.stringify(err.response.data), "E");
    } else {
      console.error("ERROR:", err.message);
      return base.api_error("9999", err.message, "E");
    }
  }
};
