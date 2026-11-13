import React from "react";

import ProductList from "../../monetization/components/management/product/list/ProductList.component";
import { createListServices, hostArgs } from "./management-lists.fixtures";
import { withHostStyles } from "./billing.fixtures";

export default {
  title: "Monetization/Management/ProductList",
  component: ProductList,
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

export const Default = { render: (args) => <ProductList {...withServices(args)} /> };

export const Spanish = { args: { locale: "es-US" }, render: (args) => <ProductList {...withServices(args)} /> };
