
import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";
const TOKEN = __ENV.TEST_TOKEN;
const TARGET_IDS = (__ENV.TEST_TARGET_IDS || "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);

if (!TOKEN || TARGET_IDS.length === 0) {
  throw new Error(
    "Debes configurar TEST_TOKEN y TEST_TARGET_IDS",
  );
}

if (new Set(TARGET_IDS).size !== TARGET_IDS.length) {
  throw new Error("Los destinatarios deben ser diferentes");
}

if (TARGET_IDS.length > 60) {
  throw new Error("No debes superar el limite de 60 reacciones");
}

export const options = {
  scenarios: {
    likes: {
      executor: "shared-iterations",
      vus: 2,
      iterations: TARGET_IDS.length,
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
  const index = exec.scenario.iterationInTest;
  const targetId = TARGET_IDS[index];

  const payload = JSON.stringify({
    toUserId: targetId,
    type: "LIKE",
  });

  const response = http.post(
    `${BASE_URL}/api/v1/likes`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "Content-Type": "application/json",
      },
    },
  );

  check(response, {
    "likes responde con HTTP 200": (res) =>
      res.status === 200,

    "like registrado sin match reciproco": (res) => {
      try {
        return res.json("match") === false;
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
