export const BUSINESS_UNIT_HEADER = "x-stoneos-business-unit";

// The active business unit the host selected (`hostContext.businessUnit`: { id, name, brand }), sent as
// `x-stoneos-business-unit` on every runtime request. Without a unit no header is sent and the backend
// resolves the unit of the person (or the consolidated view for an administrator).
export const buildBusinessUnitHeaders = (businessUnit) => {
  const businessUnitId = typeof businessUnit?.id === "string" ? businessUnit.id.trim() : "";
  return businessUnitId ? { [BUSINESS_UNIT_HEADER]: businessUnitId } : {};
};
