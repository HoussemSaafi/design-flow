import { Prop } from 'civkit';
import { LLMDto, renderExamples } from '../postrefactor/shared';
import { PPPrompt } from './base';

export class OptimizedPromptStableDiffusionDto extends LLMDto {
    @Prop({
        desc: 'The optimized prompt',
        required: true,
    })
    optimizedPrompt!: string;

    @Prop({
        desc: 'An explanation of how the optimized prompt is better than the original prompt',
        required: true,
    })
    explanation!: string;
}

const theExamples = [
    {
        input:
            `a diesel car`,

        output: {
            optimizedPrompt:
                `a highly detailed epic cinematic concept art CG render digital painting artwork: dieselpunk patrol car inspired by a locomotive. By Greg Rutkowski, Ilya Kuvshinov, WLOP, Stanley Artgerm Lau, Ruan Jia and Fenghua Zhong, trending on ArtStation, subtle muted cinematic colors, made in Maya, Blender and Photoshop, octane render, excellent composition, cinematic atmosphere, dynamic dramatic cinematic lighting, precise correct anatomy, aesthetic, very inspirational, arthouse`,

            explanation:
                `The optimized prompt for StableDiffusion provides a more detailed and specific description of the desired image, including cinematic and aesthetic elements, specific technical details, and references to trending digital artists on ArtStation. By including these details, the optimized prompt is more likely to inspire high-quality and visually striking images that align with current digital art trends. This can lead to more visually impressive and engaging images, making the optimized prompt an improvement over the more general and less specific original prompt.`,
        }
    },
    {
        input:
            'asia warrior',

        output: {
            optimizedPrompt:
                `portrait photo of a asia old warrior chief, tribal panther make up, blue on red, side profile, looking away, serious eyes, 50mm portrait photography, hard rim lighting photography–beta –ar 2:3 –beta –upbeta –upbeta`,

            explanation:
                `The optimized prompt provides more specific and detailed visual and technical details, including a portrait photo of an Asian old warrior chief with tribal panther make-up, blue on red, and a side profile. These details help guide the StableDiffusion model to create a more accurate and visually interesting image, making the optimized prompt an improvement over the original prompt.`,
        }
    },
    {
        input:
            'young female',

        output: {
            optimizedPrompt:
                `a vibrant professional studio portrait photography of a young, pale, goth, attractive, friendly, casual, delightful, intricate, gorgeous, female, piercing green eyes, wears a gold ankh necklace, femme fatale, nouveau, curated collection, annie leibovitz, nikon, award winning, breathtaking, groundbreaking, superb, outstanding, lensculture portrait awards, photoshopped, dramatic lighting, 8 k, hi res –testp –ar 3:4 –upbeta`,

            explanation:
                `The optimized prompt provides a more detailed and specific description of the desired image, including visual and technical details, specific references to influential photographers and photo awards, and a specific style and atmosphere. These details are designed to inspire the StableDiffusion model to create a more visually interesting and engaging image, making the optimized prompt an improvement over the original prompt.`,
        }
    },
    {
        input:
            'beautiful kitchen',

        output: {
            optimizedPrompt:
                `beautiful open kitchen in the style of elena of avalor overlooking aerial wide angle view of a solarpunk vibrant city with greenery, interior architecture, kitchen, eating space, rendered in octane, in the style of Luc Schuiten, craig mullins, solarpunk in deviantart, photorealistic, highly detailed, Vincent Callebaut, elena of avalor, highly detailed, –ar 16:9`,

            explanation:
                `The optimized prompt provides more specific and detailed visual and technical details for the desired image, including a specific style and atmosphere, references to influential artists and styles, and specific technical details like the use of octane render and a hi-res aspect ratio of 16:9. These details can help guide the StableDiffusion model to create a more accurate and visually interesting image, making the optimized prompt an improvement over the original prompt.`,
        }
    }
];

export default class OptimizePromptStableDiffusion extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt',
    })
    override modelOutput!: OptimizedPromptStableDiffusionDto;

    @Prop({
        desc: 'Example outputs',
        default: theExamples
    })
    examples!: typeof theExamples;

    override renderSystemPrompt() {
        const r = `You are a prompt optimizer expert model. Your output will be provided to downstream programs for further processing.
You will be provided with a user prompt as input.

Your task is to create an image that represents the task of improving prompts for StableDiffusion, a text-to-image generation model, to produce stunning and high-quality images. The image should showcase the art and science of creating prompts that inspire the model to generate beautiful and realistic visuals. Consider using metaphors or visual analogies to represent the creative process of prompt design, and explore different styles, tones, and moods to capture the complexity and richness of this task.

${renderExamples(this.examples)}

Now think step by step.
Be very careful in your response, you should act as the user, NOT yourself.

Your response MUST be in the users's language: ${this.language.toUpperCase()}
You MUST provide your output in JSON format.
`;

        return r;
    }
}
