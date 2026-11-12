import BaseApi from "../../../services/base/api.service";

/**
 * Command adapter for the monetization engine: version lifecycle (publish, activate, duplicate),
 * subscription lifecycle (subscribe, migrate, change plan, cancel, renew) and product registration.
 * Entity CRUD lives in the per-entity services; usage questions go through the usage-counter
 * read selectors (`summary`, `decision`) because the counting commands are API-key territory.
 */
export default class MonetizationDispatchService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || "";
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      publish: "/monetization/plan-version/publish",
      activate: "/monetization/plan-version/activate",
      duplicate: "/monetization/plan-version/duplicate",
      registerProduct: "/platform-infrastructure/product/register",
      subscribe: "/monetization/subscription/subscribe",
      migrate: "/monetization/subscription/migrate",
      changePlan: "/monetization/subscription/change-plan",
      cancel: "/monetization/subscription/cancel",
      renew: "/monetization/subscription/renew",
    };
  }

  async publish(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.publish });
  }

  async activate(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.activate });
  }

  async duplicate(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.duplicate });
  }

  async registerProduct(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.registerProduct });
  }

  async subscribe(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.subscribe });
  }

  async migrate(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.migrate });
  }

  async changePlan(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.changePlan });
  }

  async cancel(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.cancel });
  }

  async renew(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.renew });
  }
}
