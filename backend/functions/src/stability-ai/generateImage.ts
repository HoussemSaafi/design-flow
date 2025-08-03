import * as functions from 'firebase-functions';
import { getStorage } from 'firebase-admin/storage';
import { defineSecret } from 'firebase-functions/params';
import { grpc as GRPCWeb } from '@improbable-eng/grpc-web';
import { NodeHttpTransport } from '@improbable-eng/grpc-web-node-http-transport';

import * as Generation from './generation/generation_pb';
import { GenerationServiceClient } from './generation/generation_pb_service';
import { buildGenerationRequest, executeGenerationRequest, GenerationResponse } from './helpers';

const apiKey = defineSecret('STABILITY_AI_API_KEY');

async function uploadImageTo(response: GenerationResponse) {
    if (response instanceof Error) {
        throw response;
    }

    functions.logger.debug(
        `${response.imageArtifacts.length + response.filteredArtifacts.length} artifacts were generated.`,
    );

    const urls: string[] = [];
    const bucket = getStorage().bucket();

    for (const artifact of response.imageArtifacts) {
        const file = bucket.file(`SD2.1/image-${artifact.getSeed()}-${Date.now()}.png`);
        await file.save(Buffer.from(artifact.getBinary_asU8()), {
            metadata: { contentType: 'image/png' },
        });

        await file.makePublic();
        urls.push(file.publicUrl());
    }

    return urls;
}

export async function generateImage(prompt: string, settings: {[key: string]: any}) {
    // eslint-disable-next-line new-cap
    GRPCWeb.setDefaultTransport(NodeHttpTransport());

    const metadata = new GRPCWeb.Metadata();
    metadata.set('Authorization', 'Bearer ' + apiKey.value());

    // Create a generation client to use with all future requests
    const client = new GenerationServiceClient('https://grpc.stability.ai', {});

    const request = buildGenerationRequest('stable-diffusion-512-v2-1', {
        type: 'text-to-image',
        prompts: [{ text: prompt }],
        width: settings.width,
        height: settings.height,
        samples: 1,
        cfgScale: settings.cfgScale,
        steps: settings.steps,
        sampler: Generation.DiffusionSampler.SAMPLER_K_DPMPP_2M,
    });


    const response = await executeGenerationRequest(client, request, metadata);
    const urls = await uploadImageTo(response);
    return urls[0];
}
