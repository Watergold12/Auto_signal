const API_HEADERS = {
  "Content-Type": "application/json",
};

function getToken() {
  return localStorage.getItem("autoSignalAccessToken") || "";
}

async function request(path, options = {}) {
  const token = getToken();
  const response = await fetch(path, {
    ...options,
    headers: {
      ...API_HEADERS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const rawText = await response.text();
  let result = null;

  if (rawText) {
    try {
      result = JSON.parse(rawText);
    } catch {
      throw new Error(
        `API ${response.status} returned a non-JSON response. Check whether the backend server is running and returning valid data.`
      );
    }
  }

  if (!rawText) {
    throw new Error(
      `API ${response.status} returned an empty response. Check the backend server logs for the failed request.`
    );
  }

  if (!response.ok || result.status === "error") {
    throw new Error(result?.error?.message || "Request failed.");
  }

  return result.data;
}

export async function loginWithBroker(payload) {
  const data = await request("/api/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  localStorage.setItem("autoSignalAccessToken", data.access_token);
  localStorage.setItem("autoSignalBrokerSession", JSON.stringify(data));
  return data;
}

export async function fetchDashboard() {
  return request("/api/dashboard");
}

export async function placeOrder(payload) {
  return request("/api/orders/place", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchOrderbook() {
  return request("/api/orders");
}

export function clearBrokerSession() {
  localStorage.removeItem("autoSignalAccessToken");
  localStorage.removeItem("autoSignalBrokerSession");
}
