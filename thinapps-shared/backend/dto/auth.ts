import { Also, AuthenticationRequiredError, AutoCastable, RPC_CALL_ENVIRONMENT, htmlEscape } from 'civkit';
import functions from 'firebase-functions';
import express from 'express';
import type { AuthData } from 'firebase-functions/lib/common/providers/https';
import { getAuth, DecodedIdToken, UserRecord } from 'firebase-admin/auth';
import { ApiTokenRecord } from '../db/api-tokens';

import * as bcrypt from 'bcrypt';

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface FireBaseFunctionCtx extends functions.https.CallableContext { }
export interface FireBaseHTTPCtx {
    req: express.Request,
    res: express.Response,
}

@Also({
    openapi: {
        operation: {
            parameters: {
                'Authorization': {
                    description: htmlEscape`ID Token for authentication.\n\n` +
                        htmlEscape`- Member of <AuthDTO>\n\n` +
                        `- Authorization: Bearer {YOUR_ID_TOKEN}`
                    ,
                    in: 'header',
                    schema: {
                        anyOf: [
                            { type: 'string', format: 'jwt' }
                        ]
                    }
                },
                'X-API-Key': {
                    description: htmlEscape`API Token for authentication.\n\n` +
                        htmlEscape`- Member of <AuthDTO>\n\n` +
                        `- X-API-Key: token {YOUR_API_KEY}`
                    ,
                    in: 'header',
                    schema: {
                        anyOf: [
                            { type: 'string', format: 'x-api-key' }
                        ]
                    }
                },
            }
        }
    }
})
export class AuthDTO extends AutoCastable {

    uid?: string;
    idToken?: string;
    idTokenParsed?: DecodedIdToken;
    apiKey?: string;

    user?: UserRecord;

    static AUTH = getAuth();

    static override from(input: any) {
        const instance = super.from(input) as AuthDTO;

        const ctx = input[RPC_CALL_ENVIRONMENT];

        if (ctx.auth) {
            const firebaseAuth = ctx.auth as AuthData;
            instance.uid = firebaseAuth.uid;
            instance.idTokenParsed = firebaseAuth.token;
        }

        const req = (ctx.rawRequest || ctx.req) as express.Request | undefined;

        if (req) {
            const apiKey = req.get('x-api-key');
            const authorization = req.get('authorization');
            if (apiKey) {
                instance.apiKey = apiKey.split(' ')[1] || apiKey;
            }
            if (authorization) {
                const authToken = authorization.split(' ')[1] || authorization;

                if (authToken.includes(':')) {
                    instance.apiKey = authToken;
                } else {
                    instance.idToken = authToken;
                }
            }

        }

        if (!instance.idToken && input._idToken) {
            instance.idToken = input._idToken;
        }

        return instance;
    }

    async solveUID() {
        if (this.uid) {
            return this.uid;
        }

        if (this.apiKey) {
            const [kid, khash] = this.apiKey.split(':');
            const r = await ApiTokenRecord.fromFirestore(kid);

            if (r && (await bcrypt.compare(khash, r.hashedToken))) {
                r._ref?.update({ lastUsedAt: new Date() }).catch((error) => {
                    functions.logger.error('Error updating API key lastUsedAt', error);
                });

                this.uid = r.uid;

                return this.uid;
            }
        }

        if (this.idToken) {
            const r = await (this.constructor as typeof AuthDTO).AUTH
                .verifyIdToken(this.idToken).catch(() => undefined);
            if (r?.sub) {
                this.uid = r.sub;

                return this.uid;
            }
        }

        return undefined;
    }

    async assertUID() {
        const uid = await this.solveUID();

        if (!uid) {
            throw new AuthenticationRequiredError('Authentication failed');
        }

        return uid;
    }

    async assertUser() {
        if (this.user) {
            return this.user;
        }

        const uid = await this.solveUID();

        if (!uid) {
            throw new AuthenticationRequiredError('Authentication failed');
        }

        const user = await (this.constructor as typeof AuthDTO).AUTH.getUser(uid);

        this.user = user;

        return this.user;
    }

}
