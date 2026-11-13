import React, { useEffect, useRef, useState } from "react";
import { Chip, Tooltip } from "@mui/material";
import { CardMembership as CardMembershipIcon, Visibility as VisibilityIcon } from "@mui/icons-material";
import { Placeholder, DataGrid, PopUp, openSnackbar } from "@link-loom/react-sdk";


import SubscriptionPreview from "../preview/SubscriptionPreview.component";
import SectionIntro from "../../shared/SectionIntro.component";
import HelpHint, { helpAdornment, helpHeader } from "../../shared/HelpHint.component";
import { fetchMultipleEntities } from "../../../../../services/utils/entityServiceAdapter";
import { formatDate as formatCalendarDate, formatMoney } from "../../../../format/value-formatter";
import { useMonetizationAdmin, withMonetizationAdmin } from "../../../../admin/MonetizationAdminContext";
import { tint } from "../../../../admin/monetization-admin.theme";

const PlaceholderComponent = () => (
  <Placeholder type="table" count={6}>
    <Placeholder type="title" count={1}>
      <Placeholder type="description" count={1} />
    </Placeholder>
  </Placeholder>
);

/**
 * Who is on which plan, with the rules they were given. The amber chip is the honest headline of
 * this screen: a customer being behind the current version is normal and safe, not a fault.
 */
function SubscriptionList({ productId = "", refreshKey = 0 }) {
  const admin = useMonetizationAdmin();
  const copy = admin.labels.catalog.subscriptionList;
  const statusTitle = (status) => admin.labels.studio.catalogTitles?.statuses?.[status?.name] || status?.title || status?.name || "";
  const formatDate = (value) => formatCalendarDate(value, { locale: admin.locale }) || "—";

  // Models
  const [entities, setEntities] = useState([]);
  const [entitySelected, setEntitySelected] = useState(null);
  const [plansById, setPlansById] = useState(new Map());

  // UI states
  const [isLoading, setIsLoading] = useState(true);
  const [activeModal, setActiveModal] = useState(null);
  const [isTruncated, setIsTruncated] = useState(false);
  const fetchIdRef = useRef(0);

  const listTarget = productId ? { type: "product", id: productId, tab: "subscriptions" } : { type: "subscriptions" };

  const actions = [
    {
      id: "copy",
      label: copy.copyActions,
      type: "group",
      items: [
        { id: "copy-id", label: copy.copyId },
        { id: "copy-subject", label: copy.copySubject },
        { id: "copy-link", label: copy.copyLink },
        { id: "new-tab", label: copy.newTab },
      ],
    },
    {
      id: "quick-view",
      icon: <VisibilityIcon className="me-1 text-secondary" fontSize="small" />,
      label: copy.view,
      type: "action",
    },
  ];

  const columns = [
    {
      field: "subject_label",
      headerName: copy.customer,
      renderHeader: () => helpHeader(copy.customer, admin.labels.help.subjectIdentity),
      flex: 1.2,
      minWidth: 190,
      renderCell: (params) => (
        <section className="w-100 text-truncate">
          <span className="fw-semibold d-block text-truncate" style={{ fontSize: 13, lineHeight: 1.3 }}>
            {params.row?.subject_label || copy.unnamedCustomer}
          </span>
        </section>
      ),
    },
    {
      field: "plan_slug_snapshot",
      headerName: copy.plan,
      flex: 1,
      minWidth: 170,
      renderCell: (params) => {
        const plan = plansById.get(params.row?.plan_id);
        const isBehind = plan?.active_version_id && plan.active_version_id !== params.row?.plan_version_id;

        return (
          <section className="w-100 d-flex align-items-center gap-1 flex-wrap">
            <span className="fw-semibold" style={{ fontSize: 13 }}>
              {params.row?.plan_name_snapshot || params.row?.plan_slug_snapshot}
            </span>
            <Chip
              label={params.row?.plan_version_snapshot || "?"}
              size="small"
              variant="outlined"
              sx={{ height: 18, fontSize: 10, fontFamily: "monospace" }}
            />
            {isBehind && (
              <Tooltip title={admin.labels.help.behindVersions}>
                <Chip
                  label={copy.olderRules}
                  size="small"
                  sx={{ height: 18, fontSize: 10, fontWeight: 600, backgroundColor: tint("#ed6c02", "1A"), color: "#ed6c02" }}
                />
              </Tooltip>
            )}
          </section>
        );
      },
    },
    {
      field: "status",
      headerName: copy.status,
      flex: 0.6,
      minWidth: 100,
      renderCell: (params) => {
        const color = params.row?.status?.color || "#2e7d32";
        return (
          <section className="w-100">
            <Chip
              label={statusTitle(params.row?.status) || copy.active}
              size="small"
              sx={{ height: 20, fontSize: 10, fontWeight: 600, backgroundColor: tint(color, "1A"), color }}
            />
          </section>
        );
      },
    },
    {
      field: "current_period_end",
      headerName: copy.period,
      flex: 0.9,
      minWidth: 150,
      renderCell: (params) => (
        <section className="w-100" style={{ fontSize: 12 }}>
          {formatDate(params.row?.current_period_start)} – {formatDate(params.row?.current_period_end)}
        </section>
      ),
    },
    {
      field: "price_snapshot",
      headerName: copy.priceAgreed,
      renderHeader: () => helpHeader(copy.priceAgreed, admin.labels.help.rulesTheyKeep),
      flex: 0.7,
      minWidth: 110,
      renderCell: (params) => {
        const price = params.row?.price_snapshot;
        // Number(null) is 0 and finite — the null check must come first or a missing price shows "0".
        if (price?.amount_minor == null || !Number.isFinite(Number(price.amount_minor))) {
          return (
            <section className="w-100 text-muted" style={{ fontSize: 12 }}>
              —
            </section>
          );
        }

        const exponent = Number(params.row?.currency_exponent_snapshot) || 0;
        return (
          <section className="w-100 fw-semibold" style={{ fontSize: 12.5 }}>
            {formatMoney(price.amount_minor, params.row?.currency_snapshot, exponent, { locale: admin.locale, baseCurrency: admin.currency })}
          </section>
        );
      },
    },
    {
      field: "actions",
      headerName: copy.actions,
      type: "string",
      sortable: false,
      disableColumnMenu: true,
      editable: false,
      renderCell: "actions",
    },
  ];

  // Component Functions
  const itemOnAction = (action, entity) => {
    setEntitySelected(entity);

    switch (action) {
      case "quick-view":
        setActiveModal("quick-view");
        break;
      case "copy-id":
        navigator.clipboard.writeText(entity?.id || "");
        openSnackbar(copy.idCopied, "success");
        break;
      case "copy-subject":
        navigator.clipboard.writeText(entity?.subject_identity || "");
        openSnackbar(copy.subjectCopied, "success");
        break;
      case "copy-link":
        navigator.clipboard.writeText(admin.absoluteHrefFor(listTarget));
        openSnackbar(copy.linkCopied, "success");
        break;
      case "new-tab":
        window.open(admin.hrefFor(listTarget), "_blank");
        break;
      default:
        break;
    }
  };

  const initializeComponent = async () => {
    const myFetchId = ++fetchIdRef.current;
    setIsLoading(true);

    const [subscriptionsResponse, plansResponse] = await fetchMultipleEntities([
      { service: admin.services.subscription, payload: { queryselector: "all", pageSize: 500 } },
      { service: admin.services.plan, payload: { queryselector: "all", pageSize: 500 } },
    ]);

    if (myFetchId !== fetchIdRef.current) return;

    setIsLoading(false);

    const allPlans = plansResponse?.result?.items || [];
    setPlansById(new Map(allPlans.map((plan) => [plan.id, plan])));

    const fetched = subscriptionsResponse?.result?.items || [];
    const totalItems = Number(subscriptionsResponse?.result?.totalItems) || fetched.length;
    setIsTruncated(totalItems > fetched.length);

    let items = fetched;
    if (productId) {
      items = items.filter((subscription) => (subscription.covered_product_ids || []).includes(productId));
    }
    setEntities(items);
  };

  // Lifecycle
  useEffect(() => {
    initializeComponent();
  }, [productId, refreshKey]);

  // Render
  return (
    <section className="w-100">
      <SectionIntro
        Icon={CardMembershipIcon}
        title={admin.labels.intro.subscriptions.title}
        lead={admin.labels.intro.subscriptions.lead}
        example={admin.labels.intro.subscriptions.example}
      />

      {isTruncated && (
        <div className="alert alert-warning border-0 py-2 mb-2" style={{ fontSize: 13 }}>
          {copy.truncated}
        </div>
      )}

      {isLoading ? (
        <PlaceholderComponent />
      ) : !entities.length ? (
        <div className="alert alert-secondary text-center border-0 w-75 mx-auto">
          {copy.emptyLead} <strong>{copy.emptyEmphasis}</strong>
          {productId ? copy.emptyScope : ""}{copy.emptyTail}
        </div>
      ) : (
        <DataGrid
          locale={admin.language}
          columns={columns}
          rows={entities}
          actions={actions}
          enableActions
          onMenuItemClick={itemOnAction}
          pageSizeOptions={[10, 20, 50]}
          initialState={{ pagination: { paginationModel: { pageSize: 10 } } }}
          loading={isLoading}
          className="border-0"
        />
      )}

      <PopUp
        data-testid="popup-modal"
        id="popup-modal"
        isOpen={Boolean(activeModal)}
        setIsOpen={(isOpen) => setActiveModal(isOpen ? Boolean(activeModal) : null)}
        className="col-lg-7 col-md-10 col-12"
        styles={{ closeButtonColor: "text-black-50", borderRadius: "16px", overflow: "hidden" }}
      >
        {activeModal === "quick-view" && (
          <SubscriptionPreview entity={entitySelected} planName={plansById.get(entitySelected?.plan_id)?.name} />
        )}
      </PopUp>
    </section>
  );
}

export default withMonetizationAdmin(SubscriptionList);
