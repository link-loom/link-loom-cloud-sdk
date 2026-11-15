import { describe, it } from "node:test";
import assert from "node:assert/strict";

import ConnectorConnectionService from "../src/services/platform-infrastructure/connector-connection/connector-connection.service.js";
import ConnectorProposalService from "../src/services/platform-infrastructure/connector-proposal/connector-proposal.service.js";
import ConnectorDefinitionService from "../src/services/platform-infrastructure/connector-definition/connector-definition.service.js";

const BASE_URL = "https://llc.test";
const SESSION_HEADERS = { Authorization: "Bearer person-token", "x-organization": "org-1" };

// A service whose axios client is a recorder: it never reaches a network.
const withRecorder = (ServiceClass) => {
  const calls = [];
  const service = new ServiceClass({ baseUrl: BASE_URL, getHeaders: () => SESSION_HEADERS });
  const respond = (method) => async (url, body) => {
    calls.push({ method, url, body });
    return { data: { success: true, result: {} } };
  };
  service.request = (settings) => {
    calls.push({ headers: { ...SESSION_HEADERS, ...(settings?.headers || {}) } });
    return { get: respond("GET"), post: respond("POST"), patch: respond("PATCH") };
  };
  const last = () => calls.filter((call) => call.method).at(-1);
  return { service, last };
};

describe("connector connection client", () => {
  it("reads by selector under the platform prefix", async () => {
    const { service, last } = withRecorder(ConnectorConnectionService);

    await service.getById("c1");
    assert.equal(last().url, `${BASE_URL}/platform-infrastructure/connector/connection/id?queryselector=id&search=c1`);

    await service.getByConnectorSlug("ical.channel");
    assert.match(last().url, /connection\/connector-slug\?/);

    await service.getByBusinessUnit("bu-1");
    assert.match(last().url, /connection\/business-unit-id\?/);
  });

  it("creates, updates and runs the lifecycle on the literal routes with the id only", async () => {
    const { service, last } = withRecorder(ConnectorConnectionService);
    const base = `${BASE_URL}/platform-infrastructure/connector/connection/`;

    await service.create({ connector_slug: "ical.channel", name: "Cabin" });
    assert.deepEqual([last().method, last().url], ["POST", base]);

    await service.update({ id: "c1", name: "Cabin 3" });
    assert.deepEqual([last().method, last().url], ["PATCH", base]);

    for (const action of ["test", "pause", "resume", "revoke"]) {
      await service[action]("c1");
      assert.deepEqual([last().method, last().url, last().body], ["POST", `${base}${action}`, { id: "c1" }]);
    }

    await service.exportConfig("c1");
    assert.equal(last().url, `${base}export-config`);

    await service.importConfig({ package: { connector_slug: "ical.channel" }, businessUnitId: "bu-1" });
    assert.equal(last().url, `${base}import-config`);
    assert.equal(last().body.business_unit_id, "bu-1");
  });

  it("reads the runs of a connection", async () => {
    const { service, last } = withRecorder(ConnectorConnectionService);

    await service.runs("c1", { page: 2 });

    assert.match(last().url, /connection\/c1\/runs\?/);
  });

  it("sends the identity headers of the person and never an organization in a body", async () => {
    const calls = [];
    const service = new ConnectorConnectionService({ baseUrl: BASE_URL, getHeaders: () => SESSION_HEADERS });
    const originalRequest = Object.getPrototypeOf(ConnectorConnectionService.prototype).request;
    const client = originalRequest.call(service, { headers: SESSION_HEADERS });
    calls.push(client.defaults.headers);

    assert.equal(calls[0].Authorization, "Bearer person-token");
    assert.equal(calls[0]["x-organization"], "org-1");

    const { service: recorded, last } = withRecorder(ConnectorConnectionService);
    await recorded.pause("c1");
    assert.equal(Object.keys(last().body).includes("organization_id"), false);
  });
});

describe("connector definition client", () => {
  it("reads the catalog by all, port and slug", async () => {
    const { service, last } = withRecorder(ConnectorDefinitionService);
    const base = `${BASE_URL}/platform-infrastructure/connector/definition/`;

    await service.getAll();
    assert.match(last().url, new RegExp(`^${base}all\\?`));

    await service.getByPort("channel");
    assert.match(last().url, new RegExp(`^${base}port\\?.*search=channel`));

    await service.getBySlug("ical.channel");
    assert.match(last().url, new RegExp(`^${base}slug\\?.*search=ical.channel`));
  });
});

describe("connector sync and proposal clients", () => {
  const base = `${BASE_URL}/platform-infrastructure/connector`;

  it("replays, resends and reads the outbox of a connection", async () => {
    const { service, last } = withRecorder(ConnectorConnectionService);

    await service.resync({ id: "c1", from: "2026-01-01", jobName: "orders" });
    assert.deepEqual(
      [last().method, last().url, last().body],
      ["POST", `${base}/connection/resync`, { id: "c1", from: "2026-01-01", job_name: "orders", confirm: true }],
    );

    await service.resend("m1");
    assert.deepEqual([last().method, last().url, last().body], ["POST", `${base}/connection/resend`, { id: "m1" }]);

    await service.outbox("c1", { state: "dead" });
    assert.match(last().url, /connection\/c1\/outbox\?.*state=dead/);
  });

  it("proposes, lists, confirms and rejects with ids and never an organization", async () => {
    const { service, last } = withRecorder(ConnectorProposalService);

    await service.propose({ kind: "pause", payload: { connection_id: "c1" } });
    assert.deepEqual([last().method, last().url], ["POST", `${base}/proposal/propose`]);

    await service.list({ proposalState: "proposed", connectionId: "c1" });
    assert.match(last().url, /proposal\/\?.*proposal_state=proposed/);

    await service.confirm("p1");
    assert.deepEqual([last().url, last().body], [`${base}/proposal/confirm`, { proposal_id: "p1", confirmed: true }]);

    await service.reject("p1");
    assert.deepEqual([last().url, last().body], [`${base}/proposal/reject`, { proposal_id: "p1" }]);
    assert.equal(Object.keys(last().body).includes("organization_id"), false);
  });
});
