import { Prop } from 'civkit';
import { LLMDto, renderExamples } from '../postrefactor/shared';
import { PPPrompt } from './base';

export class OptimizedPromptMidjourneyDto extends LLMDto {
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
            `female hunter portrait`,

        output: {
            optimizedPrompt:
                `portrait photograph of Madison Beer as Pocahontas, young beautiful native american woman, perfect symmetrical face, feather jewelry, traditional handmade dress, armed female hunter warrior, (((wild west))) environment, Utah landscape, ultra realistic, concept art, elegant, ((intricate)), ((highly detailed)), depth of field, ((professionally color graded)), 8k, art by artgerm and greg rutkowski and alphonse mucha`,

            explanation:
                `The original prompt was optimized by providing greater specificity and detail, such as identifying the subject as Madison Beer portraying Pocahontas, describing physical features and attire, and emphasizing the artistic aspects like style, realism, and resolution. Additionally, it includes notable artists for reference and sets the scene within a wild west environment in Utah, ultimately providing MidJourney with more context and guidance for generating a precise and high-quality image.`,
        }
    },
    {
        input:
            'cyborg',

        output: {
            optimizedPrompt:
                `full body cyborg| full-length portrait| detailed face| symmetric| steampunk| cyberpunk| cyborg| intricate detailed| to scale| hyperrealistic| cinematic lighting| digital art| concept art`,

            explanation:
                `The optimized prompt expands on the original by specifying a full-length cyborg portrait with a detailed face and symmetry, while incorporating steampunk and cyberpunk aesthetics. Additionally, it emphasizes intricate detail, scale, hyperrealism, and cinematic lighting, which all contribute to the desired style and quality of the final generated image.`,
        }
    },
    {
        input:
            'a dragon is reading a magic book',

        output: {
            optimizedPrompt:
                `magic spell book sitting on a table in the catacombs, hypermaximalist, insanely detailed and intricate, octane render, unreal engine, 8k, by greg rutkowski and Peter Mohrbacher and magali villeneuve`,

            explanation:
                `The optimized prompt shifts focus from the original by emphasizing a magic spell book on a table in catacombs, while incorporating a hypermaximalist, detailed, and intricate style. It also suggests specific rendering techniques and high resolution, while referencing notable artists for inspiration, providing a more comprehensive and descriptive scene for the text-to-image generation model.`,
        }
    },
    {
        input:
            'treehouse in a valley',

        output: {
            optimizedPrompt:
                `valley, fairytale treehouse village covered, matte painting, highly detailed, dynamic lighting, cinematic, realism, realistic, photo real, sunset,detailed, high contrast, denoised, centered, michael whelan`,

            explanation:
                `The optimized prompt enhances the original by describing a fairytale treehouse village within a valley, focusing on detailed, realistic, and cinematic elements such as dynamic lighting and a sunset backdrop. It suggests a matte painting style, high contrast, and denoised visuals, while referencing the artist Michael Whelan for inspiration, providing a more vivid and engaging scene for the text-to-image generation model.`,
        }
    },
    {
        input:
            'a child fights against a monster wolf',

        output: {
            optimizedPrompt:
                `Starvation black monster wolves with red eyes, fight in the ice age Scenery, : concept art::1 cyberpunk::1 splatter paint::1 wide angle lens::2 Zdzislaw Beksinski style, and a little prince boy  walks to the Shining Ethereum shape sun, in winter storm, ultra detailed| 4k --v 4`,

            explanation:
                `The optimized prompt takes the original concept of a child fighting a monster wolf and transforms it into a more vivid and detailed scene. It describes the monster wolf as black with red eyes and situates the scene in an ice age landscape. The prompt adds various stylistic elements such as cyberpunk, splatter paint, and Zdzislaw Beksinski's style, while portraying a prince-like child walking towards a shining sun symbolizing Ethereum. Lastly, it emphasizes ultra-detailed visuals in 4k resolution.`,
        }
    }
];


export default class OptimizePromptMidjourney extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt',
    })
    override modelOutput!: OptimizedPromptMidjourneyDto;

    @Prop({
        desc: 'Example outputs',
        default: theExamples
    })
    examples!: typeof theExamples;

    override renderSystemPrompt() {
        const r = `You are a prompt optimizer expert model. Your output will be provided to downstream programs for further processing.
You will be provided with a user prompt as input.

Your task is to create an image that represents the task of improving prompts for MidJourney, a text-to-image generation model, to produce stunning and high-quality images. The image should showcase the art and science of creating prompts that inspire the model to generate beautiful and realistic visuals. Consider using metaphors or visual analogies to represent the creative process of prompt design, and explore different styles, tones, and moods to capture the complexity and richness of this task.

${renderExamples(this.examples)}

Now think step by step.
Be very careful in your response, you should act as the user, NOT yourself.

Your response MUST be in the users's language: ${this.language.toUpperCase()}
You MUST provide your output in JSON format. Your output is a JSON object with two fields: "optimizedPrompt" and "explanation".
`;

        return r;
    }

}
