
import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:8080";
const TOKEN = __ENV.TEST_TOKEN;

if (!TOKEN) {
  throw new Error(
    "Debes configurar TEST_TOKEN antes de ejecutar la prueba",
  );
}

export const options = {
  stages: [
    { duration: "10s", target: 5 },
    { duration: "20s", target: 5 },
    { duration: "10s", target: 0 },
  ],

  thresholds: {
    http_req_duration: ["p(95)<1000"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const response = http.get(
    `${BASE_URL}/api/v1/discovery/feed?limit=10`,
    {
      headers: {
        Authorization: `Bearer ${TOKEN}`,
      },
    },
  );

  check(response, {
    "discovery responde con HTTP 200": (res) =>
      res.status === 200,

    "discovery devuelve un arreglo de perfiles": (res) => {
      try {
        return Array.isArray(res.json("profiles"));
      } catch {
        return false;
      }
    },

    "discovery devuelve al menos un perfil": (res) => {
      try {
        const profiles = res.json("profiles");
        return Array.isArray(profiles) && profiles.length > 0;
      } catch {
        return false;
      }
    },
  });

  sleep(1);
}
