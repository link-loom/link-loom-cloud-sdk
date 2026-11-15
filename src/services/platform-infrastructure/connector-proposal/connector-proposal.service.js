import BaseApi from "../../base/api.service";

/**
 * Connector proposal client: a person or an agent proposes a change of a connection and a person with
 * permission confirms it. Needs the identity headers of a person session, injected by `getHeaders()`.
 * The organization is the one of the session and is never sent in a body. A payload never carries a
 * secret: a credential travels as a reference.
 */
export default class PlatformInfrastructureConnectorProposalService extends BaseApi {
  constructor(args) {
    super(args);

    this._getHeaders = args?.getHeaders;
    this.serviceEndpoints = {
      baseUrl: args?.baseUrl || import.meta.env.VITE_LOOM_CLOUD_BACKEND_URL || "",
      get: "/platform-infrastructure/connector/proposal/",
      propose: "/platform-infrastructure/connector/proposal/propose",
      confirm: "/platform-infrastructure/connector/proposal/confirm",
      reject: "/platform-infrastructure/connector/proposal/reject",
    };
  }

  request(settings = null) {
    return super.request({
      ...settings,
      headers: { ...(this._getHeaders ? this._getHeaders() : {}), ...(settings?.headers || {}) },
    });
  }

  // { proposalState?, connectionId?, page?, pageSize? }
  async list({ proposalState, connectionId, page, pageSize } = {}) {
    return super.get(
      { proposal_state: proposalState, connection_id: connectionId, page, pageSize },
      { endpoint: this.serviceEndpoints.get },
    );
  }

  // { kind, payload, proposer_kind?, business_unit_id? } with the payload of the kind.
  async propose(payload) {
    return super.post(payload, { endpoint: this.serviceEndpoints.propose });
  }

  // The confirmation is explicit and made by a person with permission.
  async confirm(proposalId) {
    return super.post(
      { proposal_id: proposalId, confirmed: true },
      { endpoint: this.serviceEndpoints.confirm },
    );
  }

  async reject(proposalId) {
    return super.post({ proposal_id: proposalId }, { endpoint: this.serviceEndpoints.reject });
  }
}
