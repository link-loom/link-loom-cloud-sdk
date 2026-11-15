import BaseApi from "../../base/api.service";

export default class AppEngineAppTermService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || "";
    this.serviceEndpoints = {
      baseUrl:
        args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/app-engine/term/",
      effective: "/app-engine/term/effective",
      override: "/app-engine/term/override",
      undo: "/app-engine/term/undo",
      usage: "/app-engine/term/usage",
    };
  }

  // Resolved map of the organization (or one business unit) in a language: { revision, lang, terms }.
  async effective({ businessUnitId, lang } = {}) {
    return super.get(
      { business_unit_id: businessUnitId, lang },
      { endpoint: this.serviceEndpoints.effective },
    );
  }

  // Owner rename of one term: { key, lang, forms: { one, other }, gender?, business_unit_id? }.
  async override(payload) {
    return super.post(payload, { endpoint: this.serviceEndpoints.override });
  }

  // Back to the value of the package: { key, lang, business_unit_id? }.
  async restore(payload) {
    return super.delete(payload, { endpoint: this.serviceEndpoints.override });
  }

  // Restores the previous revision of the scope: { business_unit_id? }.
  async undo(payload = {}) {
    return super.post(payload, { endpoint: this.serviceEndpoints.undo });
  }

  // Where a key appears (screens declared in `terms_used` of each app).
  async usage({ key } = {}) {
    return super.get({ key }, { endpoint: this.serviceEndpoints.usage });
  }
}
