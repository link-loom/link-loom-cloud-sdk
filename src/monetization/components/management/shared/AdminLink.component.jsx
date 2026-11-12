import React from "react";
import { Link as MuiLink } from "@mui/material";

import { useMonetizationAdmin } from "../../../admin/MonetizationAdminContext";

/**
 * A link to another management screen. The host decides the address (`getHref`) and how to get there
 * (`onNavigate`), so the screens never know the route tree they live in.
 */
function AdminLink({ target, children, ...linkProps }) {
  const { hrefFor, navigateTo } = useMonetizationAdmin();

  const handleClick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) {
      return;
    }

    event.preventDefault();
    navigateTo(target);
  };

  return (
    <MuiLink href={hrefFor(target) || "#"} onClick={handleClick} {...linkProps}>
      {children}
    </MuiLink>
  );
}

export default AdminLink;
