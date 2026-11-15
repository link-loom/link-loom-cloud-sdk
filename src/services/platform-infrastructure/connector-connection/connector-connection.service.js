import BaseApi from "../../base/api.service";

/**
 * Connector connection client: the use a person's organization makes of a connector definition.
 * Needs the identity headers of a person session, injected by `getHeaders()`. The organization is
 * the one of the session and is never sent in a body. A connection holds credential ids only.
 */
export default class PlatformInfrastructureConnectorConnectionService extends BaseApi {
  constructor(args) {
    super(args);

    this._getHeaders = args?.getHeaders;
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/platform-infrastructure/connector/connection/",
      create: "/platform-infrastructure/connector/connection/",
      update: "/platform-infrastructure/connector/connection/",
      test: "/platform-infrastructure/connector/connection/test",
      pause: "/platform-infrastructure/connector/connection/pause",
      resume: "/platform-infrastructure/connector/connection/resume",
      revoke: "/platform-infrastructure/connector/connection/revoke",
      exportConfig: "/platform-infrastructure/connector/connection/export-config",
      importConfig: "/platform-infrastructure/connector/connection/import-config",
      resync: "/platform-infrastructure/connector/connection/resync",
      resend: "/platform-infrastructure/connector/connection/resend",
    };
  }

  request(settings = null) {
    return super.request({
      ...settings,
      headers: { ...(this._getHeaders ? this._getHeaders() : {}), ...(settings?.headers || {}) },
    });
  }

  async getById(id) {
    return super.getByParameters({ queryselector: "id", search: id });
  }

  async getAll({ includeStatus, excludeStatus } = {}) {
    return super.getByParameters({
      queryselector: "organization-id",
      include_status: includeStatus,
      exclude_status: excludeStatus,
    });
  }

  async getByBusinessUnit(businessUnitId) {
    return super.getByParameters({ queryselector: "business-unit-id", search: businessUnitId });
  }

  async getByConnectorSlug(connectorSlug) {
    return super.getByParameters({ queryselector: "connector-slug", search: connectorSlug });
  }

  // { connector_slug, definition_version?, name, environment, config?, allowed_apps?, credential_ids?, business_unit_id? }
  async create(payload) {
    return super.post(payload, { endpoint: this.serviceEndpoints.create });
  }

  // { id, name?, config?, allowed_apps?, credential_ids? }
  async update(payload) {
    return super.patch(payload, { endpoint: this.serviceEndpoints.update });
  }

  async test(id) {
    return super.post({ id }, { endpoint: this.serviceEndpoints.test });
  }

  async pause(id) {
    return super.post({ id }, { endpoint: this.serviceEndpoints.pause });
  }

  async resume(id) {
    return super.post({ id }, { endpoint: this.serviceEndpoints.resume });
  }

  async revoke(id) {
    return super.post({ id }, { endpoint: this.serviceEndpoints.revoke });
  }

  // Configuration package without credentials.
  async exportConfig(id) {
    return super.post({ id }, { endpoint: this.serviceEndpoints.exportConfig });
  }

  // Lands as a draft with every credential to reconnect: { package, business_unit_id? }.
  async importConfig({ package: configPackage, businessUnitId }) {
    return super.post(
      { package: configPackage, business_unit_id: businessUnitId },
      { endpoint: this.serviceEndpoints.importConfig },
    );
  }

  // Synchronization and delivery history.
  async runs(id, { page, pageSize } = {}) {
    return super.get(
      { page, pageSize },
      { endpoint: `${this.serviceEndpoints.get}${id}/runs` },
    );
  }

  // Replays a connection from a date; the route needs the explicit confirmation and leaves an audit record.
  async resync({ id, from, jobName }) {
    return super.post(
      { id, from, job_name: jobName, confirm: true },
      { endpoint: this.serviceEndpoints.resync },
    );
  }

  // Puts a dead outgoing message back in line.
  async resend(messageId) {
    return super.post({ id: messageId }, { endpoint: this.serviceEndpoints.resend });
  }

  // Outgoing messages of a connection, optionally of one state (such as dead).
  async outbox(id, { state, page, pageSize } = {}) {
    return super.get(
      { state, page, pageSize },
      { endpoint: `${this.serviceEndpoints.get}${id}/outbox` },
    );
  }
}
