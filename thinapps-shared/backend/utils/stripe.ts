
import Stripe from 'stripe';
import dayjs from 'dayjs';

export function determineMemberLevelFromStripeInvoice(prices: {
    grantMemberLevel?: number,
    stripePriceId?: string,
    interval?: string,
}[], ...stripeInvoices: Stripe.Invoice[]) {
    let targetMemberLevel = 0;
    let memberLevelExpireAt = dayjs().add(1, 'month').toDate();

    const nowDate = new Date();
    const nowTs = Math.round(nowDate.valueOf() / 1000);

    for (const invoice of stripeInvoices) {
        for (const lineItem of invoice.lines?.data || []) {

            if (lineItem.period?.end <= nowTs) {
                continue;
            }

            const priceId = lineItem.price?.id;
            if (!priceId) {
                continue;
            }

            const price = Object.values(prices).find((p) => p.stripePriceId === priceId);
            if (!price?.grantMemberLevel) {
                continue;
            }

            if (price.grantMemberLevel > targetMemberLevel) {
                targetMemberLevel = price.grantMemberLevel;
                memberLevelExpireAt = dayjs(lineItem.period.end * 1000).toDate();
            }
        }
    }

    return [targetMemberLevel, memberLevelExpireAt] as const;
}