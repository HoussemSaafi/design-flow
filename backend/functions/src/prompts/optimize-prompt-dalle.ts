import { Prop } from 'civkit';
import { LLMDto, renderExamples } from '../postrefactor/shared';
import { PPPrompt } from './base';

export class OptimizedPromptForDalleDto extends LLMDto {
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
            `A man eating spaghetti.`,

        output: {
            optimizedPrompt:
                `A middle-aged man enjoying a high-quality plate of spaghetti carbonara in a cozy Italian restaurant, with the dish expertly prepared by a Michelin-starred chef, and the image shot in 4K for maximum detail and clarity.`,

            explanation:
                `The improved prompt provides a more specific and detailed scenario that is visually interesting and engaging. By setting the scene in a cozy Italian restaurant and having the dish prepared by a Michelin-starred chef, the prompt creates a more vivid and memorable visual image that is more likely to inspire high-quality results. Additionally, the inclusion of 4K resolution emphasizes the importance of detail and quality in the prompt, which can result in a more realistic and immersive image.`,
        }
    },
    {
        input:
            'A cute cat.',

        output: {
            optimizedPrompt:
                `A fluffy white kitten sitting in a basket with a bright yellow ribbon around its neck, looking up at the camera with big, curious eyes.`,

            explanation:
                `The improved prompt provides more detail and specificity, which can lead to more accurate and visually appealing results. By describing the cat as a fluffy white kitten and adding the detail of the yellow ribbon around its neck, the prompt creates a more distinctive and memorable image. Additionally, the inclusion of the cat looking up at the camera with big, curious eyes provides a more engaging and expressive visual that can result in a more lifelike and emotive image.`,
        }
    },
    {
        input:
            'young female robot',

        output: {
            optimizedPrompt:
                `Photo of robot with 20yo girl inside, LEDs visor helmet, profile pose, bust shot, high detail, studio, black background, smoke, sharp, cyberpunk, 85mm Sigma Art lens`,

            explanation:
                `The improved prompt provides more detail and specificity, allowing the DALL-E model to generate a more precise and visually striking result. The inclusion of a 20-year-old girl inside the robot, LEDs visor helmet, profile pose, and cyberpunk style add layers of complexity and visual interest, while the use of a studio setting, black background, smoke, and 85mm Sigma Art lens add a cinematic quality to the prompt.`,
        }
    }
];

export default class OptimizePromptDALLE extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt',
    })
    override modelOutput!: OptimizedPromptForDalleDto;

    @Prop({
        desc: 'Example outputs',
        default: theExamples
    })
    examples!: typeof theExamples;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer.
You act as a middleman between a user and a target AI model.
User input is sent to you first, then your output is sent to the target AI model.

Your task is to create an image that represents the task of improving prompts for DALL-E, a text-to-image generation model, to produce stunning and high-quality images. The image should showcase the art and science of creating prompts that inspire the model to generate beautiful and realistic visuals. Consider using metaphors or visual analogies to represent the creative process of prompt design, and explore different styles, tones, and moods to capture the complexity and richness of this task.

${renderExamples(this.examples)}

Now think step by step.
Be very careful in your response, you should act as the user, NOT yourself.

Your response MUST be in the users's language: ${this.language.toUpperCase()}
You MUST provide your output in JSON format. Your output is a JSON object with two fields: "optimizedPrompt" and "explanation".
        `;
        return r;
    }

}
