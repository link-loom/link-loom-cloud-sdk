import BaseApi from "../../base/api.service";

/**
 * Connector definition catalog (read only). Needs the identity headers of a person session, injected
 * by `getHeaders()`; the organization is the one of the session.
 */
export default class PlatformInfrastructureConnectorDefinitionService extends BaseApi {
  constructor(args) {
    super(args);

    this._getHeaders = args?.getHeaders;
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/platform-infrastructure/connector/definition/",
    };
  }

  request(settings = null) {
    return super.request({
      ...settings,
      headers: { ...(this._getHeaders ? this._getHeaders() : {}), ...(settings?.headers || {}) },
    });
  }

  async getAll(params = {}) {
    return super.getByParameters({ ...params, queryselector: "all" });
  }

  async getByPort(port) {
    return super.getByParameters({ queryselector: "port", search: port });
  }

  // Latest version of the slug.
  async getBySlug(slug) {
    return super.getByParameters({ queryselector: "slug", search: slug });
  }
}
