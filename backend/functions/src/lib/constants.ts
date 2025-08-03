const liteCredits = 200;
const standardCredits = 1000;
const maxCredits = 5000;

const PRICES: {
    [k: string]: {
        name: string;
        stripeProductId: string;
        stripePriceId: string;
        interval: 'yearly' | 'quarterly' | 'monthly' | 'one_time';
        credits: number;
        grantMemberLevel: number;
    };
} = {
    lite_yearly: {
        name: 'lite_yearly',
        stripeProductId: 'prod_NQwrdSfTGbOHHw',
        stripePriceId: 'price_1N4PgqEoTOtb5eZvGOb1laYH',
        interval: 'yearly',
        credits: liteCredits * 12,
        grantMemberLevel: 1,
    },
    lite_monthly: {
        name: 'lite_monthly',
        stripeProductId: 'prod_NQwrdSfTGbOHHw',
        stripePriceId: 'price_1Mg4yDEoTOtb5eZvNTBFQCpe',
        interval: 'monthly',
        credits: liteCredits,
        grantMemberLevel: 1,
    },
    lite_one_time: {
        name: 'lite_one_time',
        stripeProductId: 'prod_NQwrdSfTGbOHHw',
        stripePriceId: 'price_1Mg4yDEoTOtb5eZvmEdyPqoJ',
        interval: 'one_time',
        credits: liteCredits,
        grantMemberLevel: 1,
    },
    standard_yearly: {
        name: 'standard_yearly',
        stripeProductId: 'prod_NQwuCd4tbLClWT',
        stripePriceId: 'price_1N4PinEoTOtb5eZvGb6bwmGq',
        interval: 'yearly',
        credits: standardCredits * 12,
        grantMemberLevel: 2,
    },
    standard_monthly: {
        name: 'standard_monthly',
        stripeProductId: 'prod_NQwuCd4tbLClWT',
        stripePriceId: 'price_1Mg50kEoTOtb5eZvjJYr5NSn',
        interval: 'monthly',
        credits: standardCredits,
        grantMemberLevel: 2,
    },
    standard_one_time: {
        name: 'standard_one_time',
        stripeProductId: 'prod_NQwuCd4tbLClWT',
        stripePriceId: 'price_1Mg50kEoTOtb5eZv6itychGQ',
        interval: 'one_time',
        credits: standardCredits,
        grantMemberLevel: 2,
    },
    max_yearly: {
        name: 'max_yearly',
        stripeProductId: 'prod_NQwxwQtH2T558z',
        stripePriceId: 'price_1N4PkAEoTOtb5eZv0GC279dX',
        interval: 'yearly',
        credits: maxCredits * 12,
        grantMemberLevel: 3,
    },
    max_monthly: {
        name: 'max_monthly',
        stripeProductId: 'prod_NQwxwQtH2T558z',
        stripePriceId: 'price_1Mg53CEoTOtb5eZva8LNKLx0',
        interval: 'monthly',
        credits: maxCredits,
        grantMemberLevel: 3,
    },
    max_one_time: {
        name: 'max_one_time',
        stripeProductId: 'prod_NQwxwQtH2T558z',
        stripePriceId: 'price_1Mg53CEoTOtb5eZvP1UidGom',
        interval: 'one_time',
        credits: maxCredits,
        grantMemberLevel: 3,
    },
    unlimited_monthly: {
        name: 'unlimited_monthly',
        stripeProductId: 'prod_NV6P9PqV0FkrrD',
        stripePriceId: 'price_1MskG2EoTOtb5eZv0iiClC6z',
        interval: 'monthly',
        credits: 0,
        grantMemberLevel: 99,
    },
    unlimited_quarterly: {
        name: 'unlimited_quarterly',
        stripeProductId: 'prod_NV6P9PqV0FkrrD',
        stripePriceId: 'price_1NBED0EoTOtb5eZvXuKG8KxF',
        interval: 'monthly',
        credits: 0,
        grantMemberLevel: 99,
    },
};

const UNLIMITED_PLAN_NAMES = ['unlimited_monthly', 'unlimited_quarterly'];

const MAILCHIMP_LIST_ID = '74caf9a038';

const STRIPE_COUPON_IDS = {
    personal: 'not_available',
    shallowUser: 'ZwSfZAMX',
};

export { MAILCHIMP_LIST_ID, PRICES, STRIPE_COUPON_IDS, UNLIMITED_PLAN_NAMES };
