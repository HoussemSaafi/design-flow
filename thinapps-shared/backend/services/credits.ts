import {
    AssertionFailureError,
    AsyncService, objHashMd5B64Of
} from 'civkit';
import { Logger } from './logger';
import { InsufficientCreditsError } from '../lib/errors';
import { container, singleton } from 'tsyringe';
import { CreditRecord, CreditStatement, MemberLevelGrant } from '../db/credit';
import { isInteger } from 'lodash';
import { CoinCounter, HubbleHTTP } from '../3rd-party';
import { SecretExposer } from './secrets';
import _ from 'lodash';
import { AsyncContext } from './async-context';

@singleton()
export class CreditsControl extends AsyncService {

    logger = this.globalLogger.child({ service: this.constructor.name });

    hubbleAPI!: HubbleHTTP;

    constructor(
        protected globalLogger: Logger,
        protected secretExposer: SecretExposer,
        protected ctxMgr: AsyncContext,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();
        this.hubbleAPI = new HubbleHTTP(
            this.secretExposer.HUBBLE_CLIENT_ID,
            this.secretExposer.HUBBLE_CLIENT_SECRET
        );

        this.emit('ready');
    }

    clampCoinCounterToRecord(record: CreditRecord, coinCounter: CoinCounter) {
        Object.assign(record, _.pick(coinCounter, 'remaining', 'total'));

        if (coinCounter.badges) {
            let memberLevel = 0;
            let memberLevelExpireAt: Date | undefined = undefined;

            for (const [k, v] of Object.entries(coinCounter.badges)) {

                if (k.startsWith('memberLevel_')) {
                    const thisMemberLevel = parseInt(k.substring(
                        'memberLevel_'.length
                    ));

                    if (thisMemberLevel > memberLevel && thisMemberLevel < 99) {
                        memberLevel = thisMemberLevel;
                        memberLevelExpireAt = new Date(v.createdAt);
                    }
                }

            }

            if (memberLevel && memberLevel >= (record.memberLevel || 0)) {
                record.memberLevel = memberLevel;
                record.memberLevelExpireAt = memberLevelExpireAt;
            }
        }
        (record as any).connectedProducts = coinCounter.customer?.map((x) => x.app);

        return record;
    }

    async secureLocalCreditRecordFor(uid: string) {
        const record = await CreditRecord.fromFirestore(uid);
        if (!record) {
            return CreditRecord.save(CreditRecord.from({ _id: uid }).degradeForFireStore());
        }

        return record;
    }

    async secureCreditRecordFor(uid: string): Promise<CreditRecord> {
        const cached = this.ctxMgr.get(`creditsRecord-${uid}`);
        const record = cached ?? await this.secureLocalCreditRecordFor(uid);

        if (record.creditSource === 'coinCounter') {

            const r = await this.hubbleAPI.getAccountDetail(uid);
            const ccAccount = r.parsed.data;

            // record is modified in place
            this.clampCoinCounterToRecord(record, ccAccount);

        }

        this.ctxMgr.set(`creditsRecord-${uid}`, record);

        return record;
    }

    async assertCreditsFor(uid: string, amount: number) {
        if (amount <= 0 || !isInteger(amount)) {
            throw new Error('Amount must be integer greater than 0');
        }

        const record = await this.secureCreditRecordFor(uid);

        if ((record.memberLevel || 0) >= 99) {
            return record;
        }

        if (record.remaining - amount < 0) {
            throw new InsufficientCreditsError(`User ${uid} does not have enough credits: ${record.remaining}/${amount} required.`);
        }

        return record;
    }

    async increaseCreditsFor(uid: string, amount: number, reason: string, metadata?: object, unique?: any) {
        if (amount < 0 || !isInteger(amount)) {
            throw new Error('Amount must be integer greater than 0');
        }

        const record = await this.secureCreditRecordFor(uid);

        if (amount === 0) {
            return record;
        }

        const digest = Buffer.from(objHashMd5B64Of({ uid, amount, reason, metadata }), 'base64').toString('hex');

        if (record.creditSource === 'coinCounter') {

            const q = {
                amount,
                category: reason,
                metadata,
                uniq: digest as string | undefined,
            };
            if (!unique) {
                delete q.uniq;
            }

            await this.hubbleAPI.simpleTransact(uid, q);

            record.total += amount;
            record.remaining += amount;

            return record;
        }

        await CreditRecord.DB.runTransaction(async (transaction) => {
            const ptr = unique ? CreditRecord.DB.collection(`users/${uid}/creditHistory`).doc(`u-${digest}`) :
                CreditRecord.DB.collection(`users/${uid}/creditHistory`).doc();

            const r = await transaction.get(ptr);
            if (r.exists) {
                return CreditRecord.fromFirestore(uid);
            }

            transaction.update(record!._ref!, {
                total: CreditRecord.OPS.increment(amount), remaining: CreditRecord.OPS.increment(amount)
            });
            transaction.set(
                ptr,
                {
                    ...CreditStatement.from({
                        amount,
                        reason,
                        metadata,
                        createdAt: new Date()
                    })
                }
            );

            return;
        });

        return CreditRecord.fromFirestore(uid);
    }

    async decreaseCreditsFor(uid: string, amount: number, reason: string, metadata?: object, unique?: any) {
        if (amount < 0 || !isInteger(amount)) {
            throw new Error('Amount must be integer greater than 0');
        }

        const record = await this.secureCreditRecordFor(uid);

        if (amount === 0) {
            return record;
        }

        if ((record.memberLevel || 0) >= 99) {
            return record;
        }

        if (record.remaining - amount < 0) {
            throw new InsufficientCreditsError(`User ${uid} does not have enough credits: ${record.remaining}/${amount} required.`);
        }

        const digest = Buffer.from(
            objHashMd5B64Of({ uid, amount: -amount, reason, metadata }), 'base64').toString('hex');

        if (record.creditSource === 'coinCounter') {
            const q = {
                amount: -amount,
                category: reason,
                metadata,
                uniq: digest as string | undefined,
            };

            if (!unique) {
                delete q.uniq;
            }

            await this.hubbleAPI.simpleTransact(uid, q);

            record.total += amount;
            record.remaining += amount;

            return record;
        }

        await CreditRecord.DB.runTransaction(async (transaction) => {
            const ptr = unique ? CreditRecord.DB.collection(`users/${uid}/creditHistory`).doc(`u-${digest}`) :
                CreditRecord.DB.collection(`users/${uid}/creditHistory`).doc();

            const r = await transaction.get(ptr);
            if (r.exists) {
                return CreditRecord.fromFirestore(uid);
            }

            transaction.update(record!._ref!, {
                remaining: CreditRecord.OPS.increment(-amount)
            });

            transaction.set(
                ptr,
                {
                    ...CreditStatement.from({
                        amount: -amount,
                        reason,
                        metadata,
                        createdAt: new Date()
                    })
                }
            );

            return;
        });

        return CreditRecord.fromFirestore(uid) as Promise<CreditRecord>;
    }

    // Be very careful that this function returns the previous member level
    async grantMemberLevelFor(uid: string, level: number, expireAt: Date) {
        if (level < 0 || !isInteger(level)) {
            throw new Error('Member level must be integer greater than 0');
        }
        if (!(expireAt >= new Date())) {
            throw new Error('ExpireAt must be date and in the future');
        }

        const record = await this.secureCreditRecordFor(uid);

        if (record.creditSource === 'coinCounter' && level !== 0) {
            await this.hubbleAPI.grantBadge(uid, {
                name: `memberLevel_${level}`,
                metadata: {
                    level,
                },
                expireAt: expireAt.toISOString(),
            });
        }

        const nowDate = new Date();

        if (level <= (record.memberLevel || 0) && expireAt <= (record.memberLevelExpireAt || nowDate)) {
            // No point granting lower level
            return record.memberLevel;
        }

        if (record.memberLevel !== undefined &&
            level === 0 &&
            (record.memberLevelExpireAt && nowDate <= record.memberLevelExpireAt)
        ) {
            return record.memberLevel;
        }

        await CreditRecord.DB.runTransaction(async (transaction) => {
            const r = await transaction.get<MemberLevelGrant>(record!._ref!.collection('memberLevelGrant') as any);
            let targetLevel = level;
            let targetExpireAt = expireAt;

            for (const x of r.docs) {
                const d = MemberLevelGrant.fromFirestoreDoc(x);
                if (!d) {
                    transaction.delete(x.ref);
                    continue;
                }
                if (!(d.expireAt > nowDate)) {
                    transaction.delete(x.ref);
                    continue;
                }
                if (d.memberLevel > targetLevel || (d.memberLevel === targetLevel && d.expireAt > targetExpireAt)) {
                    targetLevel = d.memberLevel;
                    targetExpireAt = d.expireAt;
                }
            }

            transaction.set(record!._ref!, {
                memberLevel: level,
                memberLevelExpireAt: expireAt,
            }, { merge: true });

            transaction.set(record!._ref!.collection('memberLevelGrant').doc(), MemberLevelGrant.from({
                memberLevel: level,
                expireAt,
                createdAt: new Date()
            }).degradeForFireStore());

        });

        this.logger.info(`Grant member level ${level} to ${uid} until ${expireAt.toISOString()}`);

        return record.memberLevel;
    }

    async transferAccountToCoinCounter(uid: string) {
        const record = await this.secureCreditRecordFor(uid);
        if (record.creditSource === 'coinCounter') {
            throw new AssertionFailureError('Account already transferred to coinCounter');
        }

        const allHistories = await CreditStatement.fromFirestoreQuery(CreditStatement.DB.collection(`users/${uid}/creditHistory`).orderBy('createdAt', 'desc').limit(1999));

        const mapped = allHistories.map((x) => {

            return {
                category: x.reason,
                metadata: x.metadata,
                uniq: x._id?.startsWith('u-') ? x._id : undefined,
                amount: x.amount,
                status: 'confirmed',
                createdAt: (x.createdAt || new Date()).toISOString(),
            };
        });

        const r = await this.hubbleAPI.transferLocalAccount(uid, record.remaining, mapped);
        const account = r.parsed.data;

        await record._ref?.update({
            creditSource: 'coinCounter',
            coinCounterAccountId: account._id,
        });

        const memberLevelGrants = await MemberLevelGrant.fromFirestoreQuery(record!._ref!.collection('memberLevelGrant'));

        for (const x of memberLevelGrants) {
            if (!x.memberLevel) {
                continue;
            }
            await this.hubbleAPI.grantBadge(uid, {
                name: `memberLevel_${x.memberLevel}`,
                metadata: {
                    level: x.memberLevel,
                },
                expireAt: x.expireAt.toISOString(),
            });
        }

        return account;
    }

}

const instance = container.resolve(CreditsControl);

export default instance;
