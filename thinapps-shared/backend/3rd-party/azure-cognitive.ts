import { HTTPService } from 'civkit';
import _ from 'lodash';

export class AzureCognitiveHTTP extends HTTPService {
    name = 'AzureCognitive';
    constructor(public apiKey: string, public baseUri: string = 'https://scenex.cognitiveservices.azure.com/') {
        super(baseUri);

        this.baseHeaders['Ocp-Apim-Subscription-Key'] = `${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }

    async denseCaptions(mimeType: string, buffer: Buffer, opts?: typeof this['baseOptions']) {
        const result = await this.postBinaryWithSearchParams<{
            denseCaptionsResult?: {
                values?: Array<{
                    text: string;
                    confidence: number;
                    boundingBox: {
                        x: number;
                        y: number;
                        w: number;
                        h: number;
                    };
                }>
            }
        }>(
            `/computervision/imageanalysis:analyze`,
            {
                overload: 'stream',
                features: 'denseCaptions',
                language: 'en',
                'gender-neutral-caption': 'false',
                'api-version': '2023-02-01-preview',
            },
            buffer,
            { ...opts, headers: { 'Content-Type': mimeType, 'Content-Length': `${buffer.byteLength}` } }
        );

        return result.data.denseCaptionsResult?.values || [];
    }

    async ocr(mimeType: string, buffer: Buffer, opts?: typeof this['baseOptions']) {
        const result = await this.postBinaryWithSearchParams<{
            readResult?: {
                stringIndexType: string,
                content: string,
                pages: Array<{
                    height: number,
                    width: number,
                    angle: number,
                    pageNumber: number,
                    words: Array<{
                        content: string,
                        boundingBox: Array<number>,
                        confidence: number,
                        span: {
                            offset: number,
                            length: number
                        }
                    }>,
                    spans: Array<{
                        offset: number,
                        length: number
                    }>,
                    lines: Array<{
                        content: string,
                        boundingBox: Array<number>,
                        spans: Array<{
                            offset: number,
                            length: number
                        }>
                    }>,
                    text: string;
                    confidence: number;
                    boundingBox: {
                        x: number;
                        y: number;
                        w: number;
                        h: number;
                    };
                }>
            }
        }>(
            `/computervision/imageanalysis:analyze`,
            {
                overload: 'stream',
                features: 'read',
                'gender-neutral-caption': 'false',
                'api-version': '2023-02-01-preview',
            },
            buffer,
            { ...opts, headers: { 'Content-Type': mimeType, 'Content-Length': `${buffer.byteLength}` } }
        );

        return result.data.readResult?.pages || [];
    }
}
