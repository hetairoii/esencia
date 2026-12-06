
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";
const EMAIL = __ENV.TEST_EMAIL;
const PASSWORD = __ENV.TEST_PASSWORD;

if (!EMAIL || !PASSWORD) {
  throw new Error(
    "Debes configurar TEST_EMAIL y TEST_PASSWORD",
  );
}

export const options = {
  scenarios: {
    login: {
      executor: "shared-iterations",
      vus: 2,
      iterations: 8,
      maxDuration: "30s",
    },
  },

  thresholds: {
    http_req_duration: ["p(95)<1000"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const payload = JSON.stringify({
    email: EMAIL,
    password: PASSWORD,
  });

  const params = {
    headers: {
      "Content-Type": "application/json",
    },
  };

  const response = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    payload,
    params,
  );

  check(response, {
    "login responde con HTTP 200": (res) =>
      res.status === 200,

    "login devuelve accessToken": (res) => {
      try {
        return Boolean(res.json("accessToken"));
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
