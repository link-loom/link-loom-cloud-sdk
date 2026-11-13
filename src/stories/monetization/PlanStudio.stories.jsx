import React from "react";

import PlanStudio from "../../monetization/components/management/studio/PlanStudio.component";
import CardPreview from "../../monetization/components/management/studio/subcomponents/CardPreview.component";
import CollectionPolicyFields from "../../monetization/components/management/collection-policy/CollectionPolicyFields.component";
import FeatureRow from "../../monetization/components/management/studio/subcomponents/FeatureRow.component";
import { MonetizationAdminProvider } from "../../monetization/admin/MonetizationAdminContext";
import { buildVersions, createStudioServices, studioArgs } from "./plan-studio.fixtures";
import { withHostStyles } from "./billing.fixtures";

export default {
  title: "Monetization/Management/PlanStudio",
  component: PlanStudio,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  argTypes: {
    locale: { control: "select", options: ["en-US", "es-US"] },
    currency: { control: "text" },
    minorUnits: { control: "number" },
    theme: { control: "object" },
    labels: { control: "object" },
  },
  decorators: [withHostStyles],
};

export const WithDraft = {
  args: { ...studioArgs, services: createStudioServices() },
};

export const Spanish = {
  args: { ...studioArgs, locale: "es-US", services: createStudioServices() },
};

export const ZeroDecimalCurrency = {
  args: {
    ...studioArgs,
    currency: "JPY",
    minorUnits: 0,
    services: createStudioServices({ versions: buildVersions({ currency: "JPY", exponent: 0 }) }),
  },
};

export const AllVersionsFrozen = {
  args: { ...studioArgs, services: createStudioServices({ versions: buildVersions({ withDraft: false }) }) },
};

const inProvider = (props, child) => <MonetizationAdminProvider {...props}>{child}</MonetizationAdminProvider>;

export const Card = {
  render: () =>
    inProvider(
      { locale: "en-US", currency: "USD", minorUnits: 2 },
      <CardPreview plan={{ name: "Pro", prices: buildVersions()[1].prices, features: [] }} />,
    ),
};

export const CollectionPolicy = {
  render: () =>
    inProvider(
      { locale: "en-US" },
      <CollectionPolicyFields value={{ max_attempts: 3 }} onChange={() => {}} />,
    ),
};

export const Feature = {
  render: () =>
    inProvider(
      { locale: "en-US", currency: "USD", minorUnits: 2 },
      <FeatureRow
        feature={{ slug: "seats", name: "Seats", value_type: "number" }}
        value={{ feature_slug: "seats", number_value: 25 }}
        currency="USD"
        onChange={() => {}}
      />,
    ),
};
