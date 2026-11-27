import type { MarketplaceListingLink } from "@mesthibot/contracts/marketplace-links";
import { handler, type IpcGroupHandlers } from "./define-ipc-group";

interface MarketplaceLinkIpcDependencies {
  takePendingListing: () => MarketplaceListingLink | null;
}

export function marketplaceLinkIpcHandlers({
  takePendingListing,
}: MarketplaceLinkIpcDependencies): Pick<IpcGroupHandlers, "marketplace"> {
  return {
    marketplace: {
      takePendingListing: handler(takePendingListing),
    },
  };
}
