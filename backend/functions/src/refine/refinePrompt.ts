import llmManager from '../postrefactor/shared/services/common-llm';
import { generateQAPrompt } from './generateQAPrompt';

export type RefinePromptProps = {
    prompt: string,
    questionsAndAnswers: {
        questions: string[],
        defaultAnswers: string[];
    };
    model: {
        name: string,
        modality: string;
    };
};

const textExample = `Example of the prompt "Create a website" and the question-answer-pairs "What programming language should be used? Python" and "What framework should be used? Django" should result in the updated prompt "Create a website with Python and Django.".`;

const imageExample = `Example of the prompt "Generate a description for the following image" and the question-answer-pairs "What is the
main object in the image?" and "What are the colors dominating the scene?" should result in the updated prompt "Generate a description for
the following image: A golden sunset over a serene lake with warm hues of orange and pink spreading across the sky`;

async function refinePrompt(data: RefinePromptProps) {

    const actor = 'junior prompt engineer';
    let modelDescription = '';
    let examplePrompt = '';
    if (data.model.modality === 'text') {
        modelDescription = `a generation model like ${data.model.name}`;
        examplePrompt = textExample;
    } else if (data.model.modality === 'image') {
        modelDescription = `a text2image generation model like ${data.model.name}`;
        examplePrompt = imageExample;
    }

    const questionsAndAnswers = await generateQAPrompt(data.prompt, data.model.modality, modelDescription);
    const hasUserAnswers = data.questionsAndAnswers.defaultAnswers.length > 0;
    const stringifiedQAndA = JSON.stringify(
        hasUserAnswers ? JSON.stringify(data.questionsAndAnswers) : questionsAndAnswers
    );

    const messages = [
        { role: 'system', content: 'You are a great assistant specialized in refinement tasks.' },
        {
            role: 'user',
            content: `
            Here is a prompt of ${modelDescription} from a very ${actor}.
            #### START OF PROMPT
            ${data.prompt}
            #### END OF PROMPT

            The prompt is missing information.
            Therefore, we asked the ${actor} some questions and got answers as follows:
            #### START QUESTIONS AND ANSWERS
            ${stringifiedQAndA}
            #### END QUESTIONS AND ANSWERS

            Your task is to create an updated prompt that holds true against the question-answer-pairs.
            Return the updated prompt.
            Note:
            - only output valid json in the following format:
            {{
                "prompt": "<The updated prompt.>"
            }}

            ${examplePrompt}
            `
        }
    ];

    const response = await llmManager.run('gpt-3.5-turbo', {
        prompt: '',
        options: {
            messages
        }
    });

    const parsedResponse = JSON.parse(response) as { prompt: string; };

    const refinedPromptResponse = await llmManager.run('gpt-3.5-turbo', {
        prompt: parsedResponse.prompt
    });

    return {
        refinedPrompt: parsedResponse.prompt,
        questionsAndAnswers,
        refinedPromptResponse
    };

}

export { refinePrompt };