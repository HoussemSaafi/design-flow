import { Prop } from 'civkit';
import { LLMDto, renderExamples } from '../postrefactor/shared';
import { PPPrompt } from './base';

export class OptimizedPromptForLexicaDto extends LLMDto {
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
            `young man holds a wooden stick`,

        output: {
            optimizedPrompt:
                `young man at the top of a mountain holding a wooden stick in the right hand and a white rose on the left hand. He wears a laurel leaves crown. Art inspired by sachin teng and sam yang!! and artgerm!! and alphonse mucha, lois van baarle and ross tran!!. in the style of digital art, symmetry, hyper detailed. octane render. trending on artstation`,

            explanation:
                `The optimized prompt enhances the original by adding specific details to the scene, such as the young man standing atop a mountain, holding a wooden stick in one hand and a white rose in the other, and wearing a laurel leaves crown. It references various renowned artists for inspiration and emphasizes a digital art style with symmetry and hyper-detail. The inclusion of Octane Render and a mention of trending on ArtStation further add context and direction for generating a visually appealing image.`,
        }
    },
    {
        input:
            'motorcycle rider in the rain',

        output: {
            optimizedPrompt:
                `Futuristic cyberpunk masked assassin, half cyborg, riding a motorcycle, full body, in heavy rain, open road, neon lights, cyberpunk city, hyper realistic, unreal engine`,

            explanation:
                `The optimized prompt builds upon the original by incorporating a futuristic cyberpunk theme, describing the motorcycle rider as a half-cyborg masked assassin. The scene is set in heavy rain on an open road, surrounded by neon lights in a cyberpunk city. Emphasizing hyper-realism and suggesting the use of Unreal Engine provides a clear direction for creating a visually striking and atmospheric image.`,
        }
    },
    {
        input:
            'asian girl in star wars costume',

        output: {
            optimizedPrompt:
                `Cyberpunk, sci-fi, fantasy, kodak portra 400, 8k, soft light, volumetric lighting, highly detailed, britt marling style 3/4, portrait photo of a beautiful cyborg robot girl in a chemical laboratory + face, face is The most beautiful female star in Asia, intricate, elegant, highly detailed, digital painting, artstation, concept art, smooth, sharp focus, illustration, art by Otomo Katsuhiro and Shirō Masamune and Oshii Mamoru`,

            explanation:
                `The optimized prompt transforms the original concept by combining cyberpunk, sci-fi, and fantasy elements, presenting a beautiful cyborg robot girl in a chemical laboratory. The scene features an Asian female star as the subject, and emphasizes intricate, elegant, and highly detailed visuals. It adopts a digital painting style with smooth and sharp focus, inspired by notable artists like Otomo Katsuhiro, Shirō Masamune, and Oshii Mamoru, providing a unique and creative direction for generating the desired image.`,
        }
    },
    {
        input:
            'living room in isometric view',

        output: {
            optimizedPrompt:
                `Detailed isometric rendering of living room, unreal engine voxel rendering, video games, very cozy, nostalgia, teen girl in room in front of tv, c4d rendering, Alexander Mcqueen couture haute couture. ultra detailed rendering, octane, salvador dali style, volumetric lighting, 8k post production isometric. isometric rendering.`,

            explanation:
                `The optimized prompt expands the original concept by emphasizing a detailed isometric rendering of a cozy living room, incorporating nostalgic elements and a teen girl in front of a TV. It suggests utilizing Unreal Engine voxel rendering, C4D rendering, and Octane, while drawing inspiration from Salvador Dali's style and Alexander McQueen's couture. The mention of volumetric lighting and 8k post-production further refines the scene, providing a visually appealing and engaging direction for the generated image.`,
        }
    },
    {
        input:
            'a landscape painting',

        output: {
            optimizedPrompt:
                `Stunning landscape painting from a studio ghibli film, by noriyuki morimoto, digital artist, bright and bold colors, rolling hills and valleys, towering mountains, sprawling fields, expansive sky, sense of adventure, epic scope`,

            explanation:
                `The optimized prompt enriches the original concept by specifying a Studio Ghibli-inspired landscape painting, referencing the digital artist Noriyuki Morimoto. It emphasizes bright and bold colors, and includes detailed scene elements such as rolling hills, towering mountains, sprawling fields, and an expansive sky. This captivating setting conveys a sense of adventure and epic scope, providing a more engaging and immersive direction for the generated image.`,
        }
    }
];


export default class OptimizePromptLexica extends PPPrompt {

    @Prop({
        desc: 'The optimized prompt',
    })
    override modelOutput!: OptimizedPromptForLexicaDto;

    @Prop({
        desc: 'Example outputs',
        default: theExamples
    })
    examples!: typeof theExamples;

    override renderSystemPrompt() {
        const r = `You are a user input optimizer.
You act as a middleman between a user and a target AI model.
User input is sent to you first, then your output is sent to the target AI model.

Your task is to create an image that represents the task of improving prompts for Lexica, a text-to-image generation model, to produce stunning and high-quality images. The image should showcase the art and science of creating prompts that inspire the model to generate beautiful and realistic visuals. Consider using metaphors or visual analogies to represent the creative process of prompt design, and explore different styles, tones, and moods to capture the complexity and richness of this task.

${renderExamples(this.examples)}

Now think step by step.
Be very careful in your response, you should act as the user, NOT yourself.

Your response MUST be in the users's language: ${this.language.toUpperCase()}
You MUST provide your output in JSON format. Your output is a JSON object with two fields: "optimizedPrompt" and "explanation".
`;

        return r;
    }

}
