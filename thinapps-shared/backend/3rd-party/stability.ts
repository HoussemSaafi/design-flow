
import { HTTPService } from 'civkit';
import _ from 'lodash';


export class StabilityHTTP extends HTTPService {
    name = 'Stability';

    supportedModels = [
        'stable-diffusion-xl-1024-v1-0',
        'stable-diffusion-xl-1024-v0-9',
        'stable-diffusion-xl-beta-v2-2-2',
        'stable-diffusion-768-v2-1',
        'stable-diffusion-768-v2-0',
        'stable-diffusion-512-v2-1',
        'stable-diffusion-512-v2-0',
        'stable-diffusion-depth-v2-0',
        'stable-diffusion-v1-5',
        'stable-diffusion-v1',
    ] as const;
    supportedInPaintingModels = [
        'stable-inpainting-512-v2-0',
        'stable-inpainting-v1-0',
    ] as const;
    supportedUpScalingModels = [
        'stable-diffusion-x4-latent-upscaler',
        'esrgan-v1-x2plus',
    ] as const;

    constructor(public apiKey: string) {
        super('https://api.stability.ai');

        this.baseHeaders['Authorization'] = `Bearer ${apiKey}`;

        this.baseOptions.timeout = 1000 * 60 * 30 * 0.5;
    }


    async textToImage(payload: {
        engine_id?: string;
        height?: number;
        width?: number;
        text_prompts: { text: string, weight?: number; }[];
        cfg_scale?: number;
        clip_guidance_preset?: 'NONE' | 'FAST_BLUE' | 'FAST_GREEN' | 'SIMPLE' | 'SLOW' | 'SLOWER' | 'SLOWEST' | string;
        sampler?: 'DDIM' | 'DDPM' | 'K_DPMPP_2M' | 'K_DPMPP_2S_ANCESTRAL' | 'K_DPM_2' | 'K_DPM_2_ANCESTRAL' | 'K_EULER' | 'K_EULER_ANCESTRAL' | 'K_HEUN' | 'K_LMS' | string;
        samples?: number;
        seed?: number;
        steps?: number;
        style_preset?: '3d-model' | 'analog-film' | 'anime' | 'cinematic' | 'comic-book' | 'digital-art' | 'enhance' | 'fantasy-art' | 'isometric' | 'line-art' | 'low-poly' | 'modeling-compound' | 'neon-punk' | 'origami' | 'photographic ' | 'pixel-art ' | 'tile-texture' | string;
        extras?: object;
    }, opts?: typeof this['baseOptions']) {
        const size = ((payload.height as any) > 512 || (payload.width as any) > 512) ? 768 : 512;

        return this.postJson<{
            artifacts: Array<{
                base64?: string; finishReason: 'CONTENT_FILTERED' | 'ERROR' | 'SUCCESS'; seed?: number;
            }>;
        }>(`/v1/generation/${payload.engine_id || `stable-diffusion-${size}-v2-1`}/text-to-image`, {
            ...payload,
            engine_id: undefined,
        }, {
            responseType: 'json',
            ...opts,
        });
    }
    async imageToImage(payload: {
        engine_id?: string;
        height?: number;
        width?: number;
        text_prompts: { text: string, weight?: number; }[];
        init_image: File | Blob;
        init_image_mode?: 'IMAGE_STRENGTH' | 'STEP_SCHEDULE';
        step_schedule_start?: number;
        step_schedule_end?: number;
        image_strength?: number;
        cfg_scale?: number;
        clip_guidance_preset?: 'NONE' | 'FAST_BLUE' | 'FAST_GREEN' | 'SIMPLE' | 'SLOW' | 'SLOWER' | 'SLOWEST';
        sampler?: 'DDIM' | 'DDPM' | 'K_DPMPP_2M' | 'K_DPMPP_2S_ANCESTRAL' | 'K_DPM_2' | 'K_DPM_2_ANCESTRAL' | 'K_EULER' | 'K_EULER_ANCESTRAL' | 'K_HEUN' | 'K_LMS';
        samples?: number;
        seed?: number;
        steps?: number;
        style_preset?: '3d-model' | 'analog-film' | 'anime' | 'cinematic' | 'comic-book' | 'digital-art' | 'enhance' | 'fantasy-art' | 'isometric' | 'line-art' | 'low-poly' | 'modeling-compound' | 'neon-punk' | 'origami' | 'photographic ' | 'pixel-art ' | 'tile-texture' | string;
        extras?: object;
    }, opts?: typeof this['baseOptions']) {
        const size = ((payload.height as any) > 512 || (payload.width as any) > 512) ? 768 : 512;

        const multipartArr = [];

        for (const [k, v] of Object.entries(payload)) {
            if (v === undefined || v === null) continue;

            if (k === 'text_prompts') {
                for (const [i, vec] of (v as any[]).entries()) {

                    multipartArr.push(`text_prompts[${i}][text]`, vec.text);
                    if (vec.weight) {
                        multipartArr.push(`text_prompts[${i}][weight]`, vec.weight);
                    }

                    continue;
                }

                multipartArr.push(k, v);
            }
        }

        return this.postMultipart<{
            artifacts: Array<{
                base64?: string; finishReason: 'CONTENT_FILTERED' | 'ERROR' | 'SUCCESS'; seed?: number;
            }>;
        }>(
            `/v1/generation/${payload.engine_id || `stable-diffusion-${size}-v2-1`}/image-to-image`,
            multipartArr,
            {
                responseType: 'json',
                ...opts,
            }
        );
    }

    async upscale(payload: {
        engine_id?: string;
        height?: number;
        width?: number;
        text_prompts?: { text: string, weight?: number; }[];
        image: File | Blob;
        cfg_scale?: number;
        seed?: number;
        steps?: number;
    }, opts?: typeof this['baseOptions']) {
        const multipartArr = [];

        for (const [k, v] of Object.entries(payload)) {
            if (v === undefined || v === null) continue;
            if (k === 'engine_id') continue;

            if (k === 'text_prompts') {
                for (const [i, vec] of (v as any[]).entries()) {

                    multipartArr.push(`text_prompts[${i}][text]`, vec.text);
                    if (vec.weight) {
                        multipartArr.push(`text_prompts[${i}][weight]`, vec.weight);
                    }

                    continue;
                }

                multipartArr.push(k, v);
            }
        }

        return this.postMultipart<{
            artifacts: Array<{
                base64?: string; finishReason: 'CONTENT_FILTERED' | 'ERROR' | 'SUCCESS'; seed?: number;
            }>;
        }>(
            `/v1/generation/${payload.engine_id || payload.text_prompts ? `stable-diffusion-x4-latent-upscaler` : `esrgan-v1-x2plus`}/image-to-image/upscale`,
            multipartArr,
            {
                responseType: 'json',
                ...opts,
            }
        );
    }


    async masking(payload: {
        engine_id?: string;
        height?: number;
        width?: number;
        text_prompts: { text: string, weight?: number; }[];
        init_image: File | Blob;
        mask_source: 'MASK_IMAGE_WHITE' | 'MASK_IMAGE_BLACK' | 'INIT_IMAGE_ALPHA';
        mask_image?: File | Blob;
        cfg_scale?: number;
        clip_guidance_preset?: 'NONE' | 'FAST_BLUE' | 'FAST_GREEN' | 'SIMPLE' | 'SLOW' | 'SLOWER' | 'SLOWEST';
        sampler?: 'DDIM' | 'DDPM' | 'K_DPMPP_2M' | 'K_DPMPP_2S_ANCESTRAL' | 'K_DPM_2' | 'K_DPM_2_ANCESTRAL' | 'K_EULER' | 'K_EULER_ANCESTRAL' | 'K_HEUN' | 'K_LMS';
        samples?: number;
        seed?: number;
        steps?: number;
        style_preset?: '3d-model' | 'analog-film' | 'anime' | 'cinematic' | 'comic-book' | 'digital-art' | 'enhance' | 'fantasy-art' | 'isometric' | 'line-art' | 'low-poly' | 'modeling-compound' | 'neon-punk' | 'origami' | 'photographic ' | 'pixel-art ' | 'tile-texture' | string;
        extras?: object;
    }, opts?: typeof this['baseOptions']) {
        const multipartArr = [];

        for (const [k, v] of Object.entries(payload)) {
            if (v === undefined || v === null) continue;
            if (k === 'engine_id') continue;

            if (k === 'text_prompts') {
                for (const [i, vec] of (v as any[]).entries()) {

                    multipartArr.push(`text_prompts[${i}][text]`, vec.text);
                    if (vec.weight) {
                        multipartArr.push(`text_prompts[${i}][weight]`, vec.weight);
                    }

                    continue;
                }

                multipartArr.push(k, v);
            }
        }

        return this.postMultipart<{
            artifacts: Array<{
                base64?: string; finishReason: 'CONTENT_FILTERED' | 'ERROR' | 'SUCCESS'; seed?: number;
            }>;
        }>(
            `/v1/generation/${payload.engine_id || `stable-inpainting-512-v2-0`}/image-to-image/masking`,
            multipartArr,
            {
                responseType: 'json',
                ...opts,
            }
        );
    }
}
