import React from "react";

import FeatureList from "../../monetization/components/management/feature/list/FeatureList.component";
import { createListServices, hostArgs } from "./management-lists.fixtures";
import { withHostStyles } from "./billing.fixtures";

export default {
  title: "Monetization/Management/FeatureList",
  component: FeatureList,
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

const withServices = (args) => ({ ...hostArgs, ...args, services: createListServices() });

export const Default = { render: (args) => <FeatureList {...withServices(args)} productId="product-demo" /> };

export const Spanish = { args: { locale: "es-US" }, render: (args) => <FeatureList {...withServices(args)} productId="product-demo" /> };
