import BaseApi from "../../../services/base/api.service";

/**
 * Invoices issued by the billing engine. Reads are scoped to the organization of the API key; the
 * operator commands settle an invoice paid outside the payments provider or void one issued by mistake.
 */
export default class MonetizationInvoiceService extends BaseApi {
  constructor(args) {
    super(args);

    this.api_key = args?.apiKey || "";
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/monetization/invoice/",
      markPaid: "/monetization/invoice/mark-paid",
      void: "/monetization/invoice/void",
    };
  }

  async getByParameters(data) {
    return super.getByParameters(data);
  }

  async markPaid(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.markPaid });
  }

  async void(data) {
    return super.post(data, { endpoint: this.serviceEndpoints.void });
  }
}
