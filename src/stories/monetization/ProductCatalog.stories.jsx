import React from "react";

import FeatureManage from "../../monetization/components/management/feature/manage/FeatureManage.component";
import ProductManage from "../../monetization/components/management/product/manage/ProductManage.component";
import BillingProfileManage from "../../monetization/components/management/billing-profile/manage/BillingProfileManage.component";
import ProductBillingSettings from "../../monetization/components/management/product/billing/ProductBillingSettings.component";
import { MonetizationAdminProvider } from "../../monetization/admin/MonetizationAdminContext";
import { withHostStyles } from "./billing.fixtures";

export default {
  title: "Monetization/Management/ProductCatalog",
  tags: ["autodocs"],
  parameters: { layout: "centered" },
  argTypes: { locale: { control: "select", options: ["en-US", "es-US"] } },
  args: { locale: "en-US" },
  decorators: [withHostStyles],
};

const inProvider = (args, child) => (
  <MonetizationAdminProvider locale={args.locale} services={{}} actor={{ organization_id: "org-demo" }}>
    {child}
  </MonetizationAdminProvider>
);

export const ProductForm = { render: (args) => inProvider(args, <ProductManage />) };

export const FeatureForm = { render: (args) => inProvider(args, <FeatureManage productId="product-demo" />) };

export const FeatureFormSpanish = {
  args: { locale: "es-US" },
  render: (args) => inProvider(args, <FeatureManage productId="product-demo" />),
};

export const IssuerForm = { render: (args) => inProvider(args, <BillingProfileManage />) };

export const ProductBilling = {
  render: (args) =>
    inProvider(args, <ProductBillingSettings product={{ id: "product-demo", organization_id: "global", name: "Demo" }} />),
};
