import BaseApi from "../../../services/base/api.service";

/**
 * Fiscal profiles printed on invoices — a customer's bill-to or the issuer a product points at.
 * Saving is an upsert by owner identity.
 */
export default class MonetizationBillingProfileService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || "";
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/monetization/billing-profile/",
      save: "/monetization/billing-profile/save",
    };
  }

  async getByParameters(data) {
    return super.getByParameters(data);
  }

  async save(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.save });
  }
}
