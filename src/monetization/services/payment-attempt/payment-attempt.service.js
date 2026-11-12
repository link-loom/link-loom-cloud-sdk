import BaseApi from "../../../services/base/api.service";

/**
 * Collection attempts recorded for an invoice. The engine schedules them; an operator can ask for
 * one extra attempt right away.
 */
export default class MonetizationPaymentAttemptService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || "";
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/monetization/payment-attempt/",
      retry: "/monetization/payment-attempt/retry",
    };
  }

  async getByParameters(data) {
    return super.getByParameters(data);
  }

  async retry(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.retry });
  }
}
