import React from "react";

import SubscriptionPreview from "../../monetization/components/management/subscription/preview/SubscriptionPreview.component";
import { createListServices, demoEntity, hostArgs } from "./management-lists.fixtures";
import { withHostStyles } from "./billing.fixtures";

export default {
  title: "Monetization/Management/SubscriptionPreview",
  component: SubscriptionPreview,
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

export const Default = { render: (args) => <SubscriptionPreview {...withServices(args)} entity={demoEntity.subscription} planName="Pro" /> };

export const Spanish = { args: { locale: "es-US" }, render: (args) => <SubscriptionPreview {...withServices(args)} entity={demoEntity.subscription} planName="Pro" /> };
