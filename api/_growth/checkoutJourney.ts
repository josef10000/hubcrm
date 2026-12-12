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
  job?: FirebaseFirestore.DocumentReference,
) {
  if (!attribution.visitorId || !attribution.journeySiteId) return;
  const root = orgRef(orgId),
    visitorKey = keyOf(attribution.journeySiteId, attribution.visitorId);
  const visitorRef = root.collection("growth_visitors").doc(visitorKey),
    orderRef = root.collection("orders").doc(orderId);
  const d1Visitor = await readD1Visitor(orgId, [visitorKey]);
  return db.runTransaction(async (tx) => {
    const [visitor, site, order] = await Promise.all([
      tx.get(visitorRef),
      tx.get(root.collection("growth_sites").doc(attribution.journeySiteId)),
      tx.get(orderRef),
    ]);
    if ((!visitor.exists && !d1Visitor) || !site.exists || !order.exists || order.data()?.clientId !== clientId) return false;
    if (job) tx.delete(job);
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
    return true;
  });
}

/** Daily bounded replay. Each job contains only IDs and scheduling metadata. */
export async function reconcileCheckoutJourneys() {
  const batch = await db.collection('checkoutJourneyJobs').where('nextAt', '<=', Date.now())
    .orderBy('nextAt').limit(25).get();
  const results = await Promise.allSettled(batch.docs.map(async job => {
    const { orgId, orderId, retries } = job.data();
    try {
      const order = (await orgRef(orgId).collection('orders').doc(orderId).get()).data();
      if (!order) return await job.ref.delete();
      if (await bindCheckoutJourney(orgId, order.clientId, orderId, order.attribution, job.ref)) return true;
    } catch {
      // Provider failure or missing attribution. Never affect checkout or recreate a deleted job.
    }
    await job.ref.update({
      retries: retries + 1,
      nextAt: retries >= 6 ? null : Date.now() + 12 * 3_600_000,
      state: retries >= 6 ? 'needs_review' : 'retry',
    });
    return false;
  }));
  return { checked: batch.size, linked: results.filter(result => result.status === 'fulfilled' && result.value === true).length };
}
