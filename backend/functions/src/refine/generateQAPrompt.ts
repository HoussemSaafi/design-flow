
import llmManager from '../postrefactor/shared/services/common-llm';
import * as functions from 'firebase-functions';

const actor = 'junior prompt engineer';

const textModelExamples = `
    Example output for "Write a story about a cat that is realizing that mouses are not food but friends."
    {{
        "questions": [
            "What language should be used for the story?",
            "Who is this story for?",
            "How long should the story be?"
        ]
    }}

    Example output for "Write a website where users can search for rhymes.":
    {{
        "questions": [
            "What programming language should be used for the website?",
            "What langauges should the website support?",
            "What framework should be used for the website?",
            "What api endpoint should be used for the search?",
            "What is the name of the website?"
            "What type of rhymes should be searched for?"
        ]
    }}
`;

const imageModelExamples = `
    Example output for "Design an alien creature for a science fiction illustration.":
    {{
        "questions": [
            "What should be the creature's main physical features (e.g., number of limbs, body shape)?",
            "What type of environment does this alien inhabit?",
            "Should the creature have any bioluminescent or unique visual characteristics?",
            "Is the alien a predator, prey, or something else in its ecosystem?",
            "Should the creature have any natural defense mechanisms?"
        ]
    }}

    Example output for "Create a futuristic cityscape with towering skyscrapers.":
    {{
        "questions": [
            "Should the city be set during daytime or nighttime?",
            "Should there be any holographic advertisements or signs?",
            "What should be the overall architectural style of the skyscrapers (e.g., sleek, angular, organic)?",
            "Are there any natural elements integrated into the urban design?",
            "What type of advanced transportation should be visible in the cityscape?"
        ]
    }}
`;

const questionsPromptTemplate = (userPrompt: string, examplePrompt: string, modelDescription: string) => ([
    {
        role: 'system',
        content: 'You are a great assistant specialized in question generation for prompt refinement.'
    },
    {
        role: 'user',
        content: `
        Given the prompt from the ${actor}:
        #### START OF PROMPT
        ${userPrompt}
        #### END OF PROMPT

        Given the ${actor} prompt, generate up to 3 questions we should ask the ${actor} to refine the prompt.
        Note:
        - the question asks for implicit assumptions that are not clarified in the prompt. E.g. "What language should be used?"
        - the questions must be very precise
        - the questions must be relevant to the ${actor} prompt
        - the questions must not address to solve the prompt but to find the exact information that is missing
        - the questions must be relevant to ${modelDescription} that the ${actor} will be using
        - only output valid json

        ${examplePrompt}
        `
    }
]);

const answersPromptTemplate = (userPrompt: string, questions: string) => ([
    {
        role: 'system',
        content: `You are a great assistant specialized in very oppinionated Generation
            of default answers for prompt refinement.`
    },
    {
        role: 'user',
        content: `
        Given the prompt from the client
        #### START OF PROMPT
        ${userPrompt}
        #### END OF PROMPT

        and questions to the client to refine the prompt
        #### START QUESTIONS
        ${questions}
        #### END QUESTIONS

        generate opinionated one-word default answers for the questions.
        The default answers are answers that are most likely to be correct.
        They must be short and precise - ideally one word.
        Instead of general answers like "It can be this or that." or "It depends.", the answers must be specific.
        Note:
        - only output valid json with the following format:
        {{
            "defaultAnswers": [
                ...
            ]
        }}
        `
    }
]);

const runPrompt = async <T>(messages: { role: string, content: string; }[]): Promise<T> => {
    const response = await llmManager.run('gpt-3.5-turbo', {
        prompt: '',
        options: {
            messages
        }
    });
    return JSON.parse(response);
};

async function generateQAPrompt(prompt: string, modality: string, modelDescription: string) {
    try {
        const examplePrompt = modality === 'text' ? textModelExamples : imageModelExamples;
        const questions = (
            await runPrompt<{ questions: string[]; }>(questionsPromptTemplate(prompt, examplePrompt, modelDescription))
        ).questions;
        const defaultAnswers = (await runPrompt<{ defaultAnswers: string[]; }>(
            answersPromptTemplate(prompt, JSON.stringify(questions)))
        ).defaultAnswers;
        return {
            questions,
            defaultAnswers
        };

    } catch (error) {
        console.error(error);
        functions.logger.error(`generateQAPrompt: ${error}`);
        throw new functions.https.HttpsError('internal', `Internal Error: ${error}`);
    }

}

export { generateQAPrompt };