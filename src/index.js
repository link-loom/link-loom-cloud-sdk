// React Components
export { default as AppRuntimeHostComponent } from './components/app-engine/runtime/AppRuntimeHost.component';
export { default as AppStudioComponent } from './components/app-engine/studio/AppStudio.component';
// Deprecated: the first marketplace grid and card, kept for the Link Loom Cloud consoles that still
// render them. New hosts use `AppStoreComponent`.
export { default as AppMarketplaceGridComponent } from './components/app-engine/marketplace/AppMarketplaceGrid.component';
export { default as AppMarketplaceCardComponent } from './components/app-engine/marketplace/AppMarketplaceCard.component';

// StoneOS launchpad (sidebar rail + "My apps") and App Store — see docs/11-launchpad-host-integration.md
export { default as LaunchpadRailComponent } from './components/app-engine/launchpad/LaunchpadRail.component';
export { default as StoneOSLaunchpadSidebar } from './components/app-engine/launchpad/StoneOSLaunchpadSidebar.component';
export { default as StoneOSAppsPage } from './components/app-engine/launchpad/StoneOSAppsPage.component';
export { default as StoneOSStorePage } from './components/app-engine/launchpad/StoneOSStorePage.component';
export { default as stoneOSLaunchpadRoutes } from './features/app-engine/launchpad/stoneos-launchpad.routes';
export { default as AppLaunchpadComponent } from './components/app-engine/launchpad/AppLaunchpad.component';
export { default as AppStoreComponent } from './components/app-engine/app-store/AppStore.component';
export { default as StoneOSTabsComponent } from './components/app-engine/launchpad/StoneOSTabs.component';
export { default as StoneOSMark } from './components/app-engine/launchpad/StoneOSMark.component';
export { default as LaunchpadSearchFieldComponent } from './components/app-engine/launchpad/LaunchpadSearchField.component';
export { default as CatalogAppIconComponent, hasSvgAppIcon } from './components/app-engine/CatalogAppIcon.component';
export { LaunchpadProvider, useLaunchpadConfig } from './features/app-engine/launchpad/LaunchpadConfig.context';
export {
  LAUNCHPAD_LABELS_ES,
  APP_STORE_LABELS_ES,
  LAUNCHPAD_LABELS_ZH,
  APP_STORE_LABELS_ZH,
  launchpadLabels,
  appStoreLabels,
} from './components/app-engine/defaults/launchpad.labels';
export { LABEL_LANGUAGES, labelLanguageOf } from './components/app-engine/defaults/label-locale';
export { default as useLaunchpadApps, toPlatformEntry } from './features/app-engine/launchpad/useLaunchpadApps.hook';
export { default as useLaunchpadLayout } from './features/app-engine/launchpad/useLaunchpadLayout.hook';
export {
  LAUNCHPAD_LABELS,
  APP_STORE_LABELS,
  LAUNCHPAD_PATHS,
  STONEOS_LAUNCHPAD_SEGMENTS,
  buildLaunchpadPaths,
  LAUNCHPAD_STORAGE_NAMESPACE,
} from './components/app-engine/defaults/launchpad.defaults';
export { LAUNCHPAD_THEME, LAUNCHPAD_RAIL_THEME, SIDEBAR_THEME } from './components/app-engine/defaults/launchpad.theme';
// StoneOS platforms — the catalog, the hub page of each platform, its routes and the navbar apps menu data.
// See docs/13-platforms-and-support.md
export {
  STONEOS_PLATFORMS,
  DEFAULT_HIDDEN_PLATFORMS,
  platformsForSettings,
  platformLabels,
  platformIconSrc,
} from './components/app-engine/defaults/stoneos-platforms.catalog';
export { default as PlatformHub } from './components/app-engine/platforms/PlatformHub.component';
export { PLATFORM_HUB_LABELS } from './components/app-engine/platforms/platform-hub.labels';
export { default as stoneOSPlatformRoutes } from './features/app-engine/platforms/stoneos-platform.routes';
export { stoneOSAppsMenuItems, APPS_MENU_LABELS } from './features/app-engine/platforms/apps-menu.items';
// App Store closed values and routes — see docs/12-app-store-suites-entitlements.md
export {
  STORE_CATEGORIES,
  STORE_SCOPES,
  STORE_SORTS,
  STORE_ACCESS_STATES,
  STORE_PRICING_MODELS,
  STORE_MEDIA_TYPES,
  STORE_VISIBILITIES,
  SUITE_KINDS,
  APP_CONTRACT_KINDS,
  APP_ENGINE_ERROR_CODES,
  enumName,
  enumKeyOf,
  isEnumValue,
} from './features/app-engine/app-store/app-store.enums';
export { STORE_VIEWS, buildStorePaths } from './features/app-engine/app-store/app-store.routes';

// Context + Hooks
export { AppEngineSDKProvider, useAppEngineSDK } from './features/app-engine/context/AppEngineSDK.context';
export { default as useAppStudio } from './features/app-engine/hooks/useAppStudio';
export { default as useAppRuntime } from './features/app-engine/hooks/useAppRuntime';

// Search across the apps of an organization: Omnisearch category, launchpad results, client
// (platform-facade §10 in stoneos/docs/build-specs/_platform).
export { default as AppSearchClient, createAppSearchClient, APP_SEARCH_MIN_LENGTH } from './features/app-engine/search/app-search.client';
export {
  createAppSearchCategory,
  AppSearchHit,
  APP_SEARCH_CATEGORY_ID,
  APP_SEARCH_LABELS,
} from './features/app-engine/search/app-search.category';
export { default as useAppSearchCategory } from './features/app-engine/search/useAppSearchCategory.hook';
export { default as useAppRecordSearch } from './features/app-engine/search/useAppRecordSearch.hook';
export { createRecordSearchRunner, RECORD_SEARCH_STATUSES } from './features/app-engine/search/app-search.runner';
export { hitRuntimePath, hitPathInApp, hitEntityLabel, hitKey, hitContextLine } from './features/app-engine/search/app-search.utils';

// App Engine runtime — identity, offline data, files, directory, notifications and app kit hooks
export { default as AppIcon } from './components/app-engine/AppIcon.component';
export {
  default as AppNotificationsBridge,
  APP_NOTIFICATION_EVENT,
  APP_NOTIFICATION_OPEN_EVENT,
  APP_NOTIFICATION_ACTION_EVENT,
  requestDesktopNotificationPermission,
  useDesktopNotificationPermission,
} from './components/app-engine/notifications/AppNotificationsBridge.component';
export {
  CALENDAR_REMINDER_SIGNAL,
  notificationSignalNames,
  signalToNotification,
  buildAppRuntimeDeepLink,
} from './components/app-engine/notifications/app-notification-signals';
export { default as VeripassLogo } from './components/app-engine/runtime/identity/VeripassLogo.component';
export { buildAppsNamespace, APP_OPEN_REASONS } from './features/app-engine/runtime/apps/app-apps';
export { TermsProvider, useTerm, useTerms } from './features/app-engine/terms/Terms.context';
export { resolveTerm, resolveTermTokens, listTermKeys, buildTermsNamespace, createTx, TERM_MODIFIERS } from './features/app-engine/terms/terms.resolver';
export { clearAppDataCache, VERIPASS_LOGOUT_EVENT } from './features/app-engine/runtime/data/data-cache';
export { default as AppDataClient } from './features/app-engine/runtime/data/data-client';
export { applyPatchOperations, validatePatchOperations, PATCH_OPERATIONS } from './features/app-engine/runtime/data/data-patch';
export { createLoomIdentityHeaders, createSessionIdentityHeaders } from './features/app-engine/runtime/shared/loom-identity.client';
export {
  APP_BACKEND_API_VERSION,
  buildAppBackendPrefix,
  createAppBackend,
  createAppBackendClient,
} from './features/app-engine/runtime/backend/app-backend.client';
export {
  RUNTIME_MODULE_LOADERS,
  STATIC_RUNTIME_MODULES,
  ensureRuntimeModules,
} from './components/app-engine/runtime/runtime-modules/runtime-modules.registry';
export {
  OFFLINE_STATES,
  OUTBOX_ENTRY_STATES,
  OFFLINE_CLIENT_ID_HEADER,
  OFFLINE_METHODS,
  DEFAULT_BACKOFF,
  computeBackoffDelay,
  createOfflineStore,
  createOfflineStoreFromSdk,
  createBackendSender,
} from './features/app-engine/runtime/offline/offline-store';
export { clearAllOfflineData } from './features/app-engine/runtime/offline/offline-storage';
export { default as useOfflineStatus } from './features/app-engine/hooks/useOfflineStatus';
export { default as useAppData } from './features/app-engine/hooks/useAppData';
export { default as useAutosave } from './features/app-engine/hooks/useAutosave';
export { default as useRecents } from './features/app-engine/hooks/useRecents';
export { default as useAppSettings } from './features/app-engine/hooks/useAppSettings';
export { default as useConnectivity } from './features/app-engine/hooks/useConnectivity';
export { default as usePresence } from './features/app-engine/hooks/usePresence';
export { default as useStorageUsage } from './features/app-engine/hooks/useStorageUsage';

// App Engine Command Contributions — Command Center integration
export { default as useAppEngineCommandContributions } from './features/app-contributions/useAppEngineCommandContributions.hook';
export { compileContributionHandler } from './features/app-contributions/handler-compiler';
export { resolveIconByName as resolveContributionIcon } from './features/app-contributions/icon-resolver';

// App Engine Chain Contributions — cross-app output→input wiring
export { default as useAppEngineChainContributions } from './features/app-contributions/useAppEngineChainContributions.hook';
export { compileChainAppEmbed } from './features/app-contributions/chain-compiler';
export { dispatchEmbedToCommandCenter } from './features/app-contributions/command-center-dispatch';

// Services
export { default as AppEngineAppDefinitionService } from './services/app-engine/app-definition/app-definition.service';
export { default as AppEngineAppVersionService } from './services/app-engine/app-version/app-version.service';
export { default as AppEngineAppFileService } from './services/app-engine/app-file/app-file.service';
export { default as AppEngineAppBuildService } from './services/app-engine/app-build/app-build.service';
export { default as AppEngineAppSessionService } from './services/app-engine/app-session/app-session.service';
export { default as AppEngineAppPreferenceService } from './services/app-engine/app-preference/app-preference.service';
export { default as AppEngineAppTermService } from './services/app-engine/app-term/app-term.service';
export { default as AppEngineAppScaffoldService } from './services/app-engine/app-scaffold/app-scaffold.service';
export { default as AppEngineStoreService } from './services/app-engine/app-store/app-store.service';
export { default as AppEngineAppSuiteService } from './services/app-engine/app-suite/app-suite.service';
export { default as AppEngineAppEntitlementService } from './services/app-engine/app-entitlement/app-entitlement.service';
export { default as PlatformInfrastructureConnectorDefinitionService } from './services/platform-infrastructure/connector-definition/connector-definition.service';
export { default as PlatformInfrastructureConnectorConnectionService } from './services/platform-infrastructure/connector-connection/connector-connection.service';
export { default as PlatformInfrastructureConnectorProposalService } from './services/platform-infrastructure/connector-proposal/connector-proposal.service';

// Adapters
export { default as fetchAllPages } from './services/utils/fetchAllPages';
export {
  fetchEntityCollection,
  fetchMultipleEntities,
  updateEntityRecord,
  createEntityRecord,
  deleteEntityRecord,
} from './services/utils/entityServiceAdapter';

// ── Signals — realtime one-way event engine (send + receive) ──────
export { default as BaseSignalStream } from './streams/base/base-signal-stream';
export { default as SignalStream } from './streams/communication/signal/signal-stream';
export { default as useSignals } from './hooks/useSignals';
export { default as SignalConsumer } from './consumers/signal-consumer';
export { default as SignalPublisher } from './publishers/signal-publisher';

// ── Event Bus — durable messaging engine (topics, consumer groups, offsets) ──
export { default as EventBusProducer } from './communication/event-bus/producer';
export { default as EventBusConsumer } from './communication/event-bus/consumer';
export { default as useEventBus } from './communication/event-bus/use-event-bus';

// ── Monetization — products, plans, subscriptions and usage ─────────────────
// The catalog and metering clients are framework-agnostic on purpose: most sites that render pricing
// are static builds, so they use the global fetch and take every setting from their constructor.
export { default as PricingCatalogClient } from './monetization/catalog/catalog-client';
export { default as MeteringClient } from './monetization/metering/metering-client';
export { QuotaExceededError } from './monetization/metering/metering-client';
export { default as usePricingCatalog } from './monetization/catalog/use-pricing-catalog';
export { default as useMetering } from './monetization/metering/use-metering';
export { default as useEntitlement } from './monetization/metering/use-entitlement';
export { default as useUsage } from './monetization/hooks/use-usage';
export { default as useBilling } from './monetization/hooks/use-billing';
export { default as useInvoices } from './monetization/hooks/use-invoices';
export { default as useBillingProfile } from './monetization/hooks/use-billing-profile';
export { default as useBillingAccess } from './monetization/hooks/use-billing-access';
export {
  formatPrice,
  formatCyclePrice,
  formatUsage,
  usagePercentage,
  formatPeriod,
  formatMoney,
  formatDate,
  formatDateRange,
  formatCountry,
  formatNumber,
  formatAmountMinor,
  formatDateTime,
} from './monetization/format/value-formatter';
export { default as PricingTableComponent } from './monetization/components/pricing-table/PricingTable.component';
export { default as PricingPlanCardComponent } from './monetization/components/pricing-table/PricingPlanCard.component';
export { default as BillingSummaryComponent } from './monetization/components/billing/BillingSummary.component';
export { default as UsagePanelComponent } from './monetization/components/billing/UsagePanel.component';
export { default as BillingCenterComponent, BILLING_SECTION_IDS } from './monetization/components/billing/center/BillingCenter.component';
export { default as BillingAccessGateComponent } from './monetization/components/billing/access-gate/BillingAccessGate.component';
// `mergeDefaults` is intentionally not re-exported here: App Engine already exports a helper by that
// name, and two of them at the package root would collide. Hosts override copy through the `labels`
// and `theme` props rather than merging by hand.
export {
  MONETIZATION_THEME,
  PRICING_TABLE_DEFAULTS,
  BILLING_SUMMARY_DEFAULTS,
  BILLING_CENTER_DEFAULTS,
  BILLING_ACCESS_DEFAULTS,
  BILLING_SUMMARY_TRANSLATIONS,
  BILLING_CENTER_TRANSLATIONS,
  BILLING_ACCESS_TRANSLATIONS,
  TAX_ID_TYPES_BY_COUNTRY,
} from './monetization/defaults/monetization.defaults';
export { default as PlatformProductService } from './monetization/services/product/product.service';
export { default as MonetizationFeatureService } from './monetization/services/feature/feature.service';
export { default as MonetizationPlanService } from './monetization/services/plan/plan.service';
export { default as MonetizationPlanVersionService } from './monetization/services/plan-version/plan-version.service';
export { default as MonetizationPlanCatalogService } from './monetization/services/plan-catalog/plan-catalog.service';
export { default as MonetizationSubscriptionService } from './monetization/services/subscription/subscription.service';
export { default as MonetizationUsageCounterService } from './monetization/services/usage-counter/usage-counter.service';
export { default as MonetizationBillingRecordService } from './monetization/services/billing-record/billing-record.service';
export { default as MonetizationBillingService } from './monetization/services/billing/billing.service';
export { default as MonetizationInvoiceService } from './monetization/services/invoice/invoice.service';
export { default as MonetizationPaymentAttemptService } from './monetization/services/payment-attempt/payment-attempt.service';
export { default as MonetizationBillingProfileService } from './monetization/services/billing-profile/billing-profile.service';
export { default as MonetizationDispatchService } from './monetization/services/dispatch/dispatch.service';

// Management screens (plan studio, products, features, subscriptions, usage). The host passes the
// services, labels, theme, locale, currency, minorUnits, getHref/onNavigate and actor by props.
export { MonetizationAdminProvider, useMonetizationAdmin, withMonetizationAdmin } from './monetization/admin/MonetizationAdminContext';
export { MONETIZATION_ADMIN_THEME } from './monetization/admin/monetization-admin.theme';
export { MONETIZATION_ADMIN_LABELS, resolveAdminLabels } from './monetization/admin/monetization-admin.labels';
export { default as SectionIntro } from './monetization/components/management/shared/SectionIntro.component';
export { default as HelpHint, helpAdornment, helpHeader } from './monetization/components/management/shared/HelpHint.component';
export { default as PlanStudio } from './monetization/components/management/studio/PlanStudio.component';
export { default as PlanList } from './monetization/components/management/plan/list/PlanList.component';
export { default as PlanQuickCreate } from './monetization/components/management/plan/quick-actions/create/PlanQuickCreate.component';
export { default as ProductList } from './monetization/components/management/product/list/ProductList.component';
export { default as ProductManage } from './monetization/components/management/product/manage/ProductManage.component';
export { default as ProductWorkspace } from './monetization/components/management/product/workspace/ProductWorkspace.component';
export { default as ProductBillingSettings } from './monetization/components/management/product/billing/ProductBillingSettings.component';
export { default as BillingProfileManage } from './monetization/components/management/billing-profile/manage/BillingProfileManage.component';
export { default as FeatureList } from './monetization/components/management/feature/list/FeatureList.component';
export { default as FeatureManage } from './monetization/components/management/feature/manage/FeatureManage.component';
export { default as SubscriptionList } from './monetization/components/management/subscription/list/SubscriptionList.component';
export { default as SubscriptionPreview } from './monetization/components/management/subscription/preview/SubscriptionPreview.component';
export { default as UsageAdminPanel } from './monetization/components/management/usage/UsageAdminPanel.component';

// Shared UI Components + Utilities
export { default as PinnedAppsWidget } from './components/app-engine/PinnedAppsWidget.component';
export { default as DynamicMuiIcon } from './components/app-engine/DynamicMuiIcon.component';
export { getCategoryIcon, getCategoryTint } from './components/app-engine/categoryIcon.util';

// UI Defaults + Utilities
export {
  STUDIO_UI_DEFAULTS,
  MARKETPLACE_UI_DEFAULTS,
  RUNTIME_UI_DEFAULTS,
  mergeDefaults,
} from './components/app-engine/defaults/appEngine.defaults';

// ── Support Components ────────────────────────────────────────────
export { default as SupportHubComponent } from './components/support/hub/SupportHub.component';
export { default as SupportIncidentsListComponent } from './components/support/incidents/SupportIncidentsList.component';
export { default as SupportGuideDetailComponent } from './components/support/guides/SupportGuideDetail.component';
export { default as SupportCaseFormComponent } from './components/support/case-form/SupportCaseForm.component';
export { default as SupportCaseListComponent } from './components/support/cases/SupportCaseList.component';
export { default as SupportCaseDetailComponent } from './components/support/cases/SupportCaseDetail.component';
export { default as SupportAssistantPanelComponent } from './components/support/assistant/SupportAssistantPanel.component';
export { default as SupportIncidentBannerComponent } from './components/support/incidents/SupportIncidentBanner.component';
export { default as SupportCategoryGridComponent } from './components/support/categories/SupportCategoryGrid.component';
export { default as SupportAllCategoriesComponent } from './components/support/categories/SupportAllCategories.component';
export { default as SupportStatusBadgeComponent } from './components/support/shared/SupportStatusBadge.component';
export { default as SupportSeverityBadgeComponent } from './components/support/shared/SupportSeverityBadge.component';
export { default as SupportEmptyStateComponent } from './components/support/shared/SupportEmptyState.component';
export { default as SupportTimelineBlockComponent } from './components/support/timeline/SupportTimelineBlock.component';
export { default as SupportResponseComposerComponent } from './components/support/timeline/SupportResponseComposer.component';

// Support UI Defaults
export {
  SUPPORT_THEME,
  SUPPORT_HUB_DEFAULTS,
  SUPPORT_CASE_FORM_DEFAULTS,
  SUPPORT_CASE_LIST_DEFAULTS,
  SUPPORT_CASE_DETAIL_DEFAULTS,
  SUPPORT_ASSISTANT_DEFAULTS,
  SUPPORT_INCIDENT_BANNER_DEFAULTS,
  SUPPORT_CATEGORY_GRID_DEFAULTS,
  STATUS_CONFIG,
  SEVERITY_CONFIG,
  PRIORITY_CONFIG,
} from './components/support/defaults/support.defaults';

// Support center — the whole help center of a product as one route group, see docs/13-platforms-and-support.md
export { default as SupportCenterLayout } from './components/support/center/SupportCenterLayout.component';
export { default as supportCenterRoutes, supportCenterChildRoutes } from './features/support/center/support-center.routes';
export { SUPPORT_CENTER_LABELS } from './components/support/center/support-center.labels';
export { SUPPORT_SUB_PAGES } from './components/support/center/support-center.navigation';
export { default as SupportHubSubPage } from './components/support/center/sub-pages/SupportHubSubPage.component';
export { default as SupportCasesSubPage } from './components/support/center/sub-pages/SupportCasesSubPage.component';
export { default as SupportNewCaseSubPage } from './components/support/center/sub-pages/SupportNewCaseSubPage.component';
export { default as SupportCaseDetailSubPage } from './components/support/center/sub-pages/SupportCaseDetailSubPage.component';
export { default as SupportAssistantSubPage } from './components/support/center/sub-pages/SupportAssistantSubPage.component';
export { default as SupportIncidentsSubPage } from './components/support/center/sub-pages/SupportIncidentsSubPage.component';
export { default as SupportGuideDetailSubPage } from './components/support/center/sub-pages/SupportGuideDetailSubPage.component';
export { default as SupportCategoriesSubPage } from './components/support/center/sub-pages/SupportCategoriesSubPage.component';

// Support Context + Hook
export { SupportSDKProvider, useSupportSDK } from './features/support/context/SupportSDK.context';

// Forms Services
export { default as FormsSubmissionService } from './services/forms/form-submission/form-submission.service';

// Support Services
export { default as SupportNamespaceService } from './services/support/support-namespace/support-namespace.service';
export { default as SupportIssueCategoryService } from './services/support/support-issue-category/support-issue-category.service';
export { default as SupportCaseService } from './services/support/support-case/support-case.service';
export { default as SupportCaseMessageService } from './services/support/support-case-message/support-case-message.service';
export { default as SupportIncidentService } from './services/support/support-incident/support-incident.service';
export { default as SupportQuickGuideService } from './services/support/support-quick-guide/support-quick-guide.service';

// Storage — Finder-style browser (operator console and user Files) and its client
export { default as StorageBrowser, STORAGE_VIEWS } from './components/storage/browser/StorageBrowser.component';
export { STORAGE_BROWSER_LABELS } from './components/storage/defaults/storage.labels';
export { formatFileSize } from './components/storage/shared/storage.helpers';
// What a person may do with one object — the rules every file surface reads instead of inventing.
export { storageCapabilities, selectionCapabilities, STORAGE_VERBS } from './components/storage/shared/storage.capabilities';
export { default as StorageShareDialog } from './components/storage/dialogs/StorageShareDialog.component';
export { default as StorageNameDialog } from './components/storage/dialogs/StorageNameDialog.component';
export { default as StorageMoveDialog } from './components/storage/dialogs/StorageMoveDialog.component';
export { default as StorageDeleteDialog } from './components/storage/dialogs/StorageDeleteDialog.component';
export { default as StorageObjectService } from './services/storage/storage-object/storage-object.service';
export { default as FilePickerDialog, FILE_PICKER_LABELS } from './components/storage/picker/FilePickerDialog.component';
export { createEmojiPicker, EMOJI_DATA } from './components/emoji/emoji-picker.client';
