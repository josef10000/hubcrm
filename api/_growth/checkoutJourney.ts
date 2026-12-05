import { db } from "../_utils/firebase.js";
import { orgRef } from "../_operations/store.js";
import { keyOf } from "./ingestion.js";

/** Associates a browser journey with a server-created checkout; money stays owned by payment handlers. */
export async function bindCheckoutJourney(
  orgId: string,
  clientId: string,
  orderId: string,
  attribution: Record<string, string>,
) {
  if (!attribution.visitorId || !attribution.journeySiteId) return;
  const root = orgRef(orgId),
    visitorKey = keyOf(attribution.journeySiteId, attribution.visitorId);
  const visitorRef = root.collection("growth_visitors").doc(visitorKey),
    orderRef = root.collection("orders").doc(orderId);
  await db.runTransaction(async (tx) => {
    const [visitor, site, order] = await Promise.all([
      tx.get(visitorRef),
      tx.get(root.collection("growth_sites").doc(attribution.journeySiteId)),
      tx.get(orderRef),
    ]);
    if (!visitor.exists || !site.exists || !order.exists) return;
    const data = visitor.data()!,
      conflict = Boolean(data.clientId && data.clientId !== clientId);
    tx.set(
      visitorRef,
      conflict
        ? { identityConflict: true }
        : {
            clientId,
            identificationSource: "checkout_link",
            identifiedAt: Date.now(),
          },
      { merge: true },
    );
    tx.set(
      orderRef,
      {
        journey: {
          visitorKey,
          siteId: attribution.journeySiteId,
          firstTouch: data.firstTouch || null,
          lastTouch: data.lastTouch || null,
          identityConflict: conflict,
        },
      },
      { merge: true },
    );
  });
}
