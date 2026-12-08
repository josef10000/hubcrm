import { db } from "../_utils/firebase.js";
import { orgRef } from "../_operations/store.js";
import { keyOf } from "./journeyKeys.js";
import { readD1Visitor } from "./d1Journey.js";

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
  const d1Visitor = await readD1Visitor(orgId, [visitorKey]);
  await db.runTransaction(async (tx) => {
    const [visitor, site, order] = await Promise.all([
      tx.get(visitorRef),
      tx.get(root.collection("growth_sites").doc(attribution.journeySiteId)),
      tx.get(orderRef),
    ]);
    if ((!visitor.exists && !d1Visitor) || !site.exists || !order.exists) return;
    const data = visitor.data() ?? {},
      conflict = Boolean(data.clientId && data.clientId !== clientId);
    const firstTouch = [data.firstTouch, d1Visitor?.firstTouch].filter(Boolean).sort((a, b) => a.at - b.at)[0] ?? null;
    const lastTouch = [data.lastTouch, d1Visitor?.lastTouch].filter(Boolean).sort((a, b) => b.at - a.at)[0] ?? null;
    tx.set(
      visitorRef,
      conflict
        ? { identityConflict: true }
        : {
            clientId,
            siteId: attribution.journeySiteId,
            visitorId: attribution.visitorId,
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
          firstTouch,
          lastTouch,
          identityConflict: conflict,
        },
      },
      { merge: true },
    );
  });
}
