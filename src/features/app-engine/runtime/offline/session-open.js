export const OPEN_DEADLINE_MS = 8000;
export const NO_ANSWER = Symbol("session-open-no-answer");

const GATEWAY_STATUS_CODES = [502, 503, 504];

// BaseApi hands back the body of a failed call and drops the HTTP status: a gateway answers with its own
// page (not an App Engine envelope) or with an envelope that mirrors the status code.
export const isGatewayAnswer = (response) => {
  if (!response) return false;
  if (typeof response !== "object") return true;
  return GATEWAY_STATUS_CODES.includes(response.status);
};

// A call that never reached the server, or reached a gateway with nothing behind it, is a missing network.
export const isUnreachableAnswer = (response) => !response || isGatewayAnswer(response);

// Resolves with NO_ANSWER when the call is still open after the deadline; the call itself keeps running.
export const waitForOpenAnswer = (openCall, deadlineMs = OPEN_DEADLINE_MS) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(NO_ANSWER), deadlineMs);
    openCall.then(
      (response) => {
        clearTimeout(timer);
        resolve(response);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
