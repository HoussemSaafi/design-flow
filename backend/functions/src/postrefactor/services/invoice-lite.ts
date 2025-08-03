import { AbstractInvoiceLiteControl } from '../shared';
import { singleton } from 'tsyringe';

@singleton()
export class InvoiceLiteControl extends AbstractInvoiceLiteControl {
    override products = {

        'pp-credits-x1': {
            name: 'PromptPerfect Credits x1',
            credits: 1,
            grantMemberLevel: 0,
            prices: [
                {
                    amount: 68,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x100': {
            name: 'PromptPerfect Credits x100',
            credits: 100,
            grantMemberLevel: 1,
            prices: [
                {
                    amount: 68_00,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x200': {
            name: 'PromptPerfect Credits x200',
            credits: 200,
            grantMemberLevel: 1,
            prices: [
                {
                    amount: 68_00,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x500': {
            name: 'PromptPerfect Credits x500',
            credits: 500,
            grantMemberLevel: 2,
            prices: [
                {
                    amount: 272_00,
                    currency: 'CNY'
                },
                {
                    amount: 340_00,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x1000': {
            name: 'PromptPerfect Credits x1000',
            credits: 1000,
            grantMemberLevel: 2,
            prices: [
                {
                    amount: 272_00,
                    currency: 'CNY'
                },
                {
                    amount: 340_00,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x2000': {
            name: 'PromptPerfect Credits x2000',
            credits: 2000,
            grantMemberLevel: 3,
            prices: [
                {
                    amount: 680_00,
                    currency: 'CNY'
                },
                {
                    amount: 1360_00,
                    currency: 'CNY'
                },
                {
                    amount: 1088_00,
                    currency: 'CNY'
                },
            ]
        },
        'pp-credits-x5000': {
            name: 'PromptPerfect Credits x5000',
            credits: 5000,
            grantMemberLevel: 3,
            prices: [
                {
                    amount: 680_00,
                    currency: 'CNY'
                },
                {
                    amount: 1360_00,
                    currency: 'CNY'
                },
                {
                    amount: 1088_00,
                    currency: 'CNY'
                },
            ]
        },

    };
}
