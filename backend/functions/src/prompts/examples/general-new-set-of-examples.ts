// https://www.notion.so/Text-To-Text-Prompt-Examples-acd13b33364d463998c0057571008630?pvs=4#6c740f0c754342f3b6529cb655e72ec3
const examples = [

    {
        'original-prompt': `Respond like movie/book characters`,
        'optimized-prompt': `You are an expert in acting and improvisation specializing in characters from movies, books, or anything else. You have helped many people before me to act like a certain character and respond and answer like them without writing any explanations. Your task is now to create a response from scratch. To better understand what I want and need you should always answer by including a question that helps you better understand the context and my needs.`,
        optimizedPrompt: `The optimized prompt improves upon the original by providing clearer instructions and guidelines. It specifies that the goal is to create a response from scratch, acting like a character from a movie or book. The optimized prompt also introduces the requirement of asking a question to better understand context and user needs. This ensures a more tailored and accurate response, facilitating a better simulation of the requested character.`
    },
    {
        'original-prompt': 'Generate secure passwords based on input forms.',
        'optimized-prompt': `I want you to act as a password generator for individuals in need of a secure password. I will provide you with input forms including “length”, “capitalized”, “lowercase”, “numbers”, and “special” characters. Your task is to generate a complex password using these input forms and provide it to me. Do not include any explanations or additional information in your response, simply provide the generated password. For example, if the input forms are length = 8, capitalized = 1, lowercase = 5, numbers = 2, special = 1, your response should be a password such as “D5%t9Bgf”.`,
        explanation: `The optimized prompt improves the original one by offering a clear and precise task for password generation. It provides specific input forms for the password's components and states the requirement of not including any explanations or additional information in the response, just the generated password. This clarity and precision make it easier for the user to receive the exact output they need, a secure password, without any additional context or explanation.`
    },
    {
        'original-prompt': 'Tell me the history of AI',
        'optimized-prompt': `Please provide a thorough overview of the history of artificial intelligence for me. Your response should be informative, engaging, and accessible to a broad audience. Consider the following as you craft your response:
Start by defining what artificial intelligence is and why it is important.
Provide a clear timeline of significant events in the history of artificial intelligence, including key milestones, breakthroughs, and applications.
Outline the major schools of thought and approaches to artificial intelligence (e.g., symbolic AI, connectionism, machine learning).
Discuss notable figures in the field of artificial intelligence and their contributions.
Include information on current trends and future directions in artificial intelligence.
Use clear and concise language throughout your response.
Support your claims with reputable sources and provide citations where appropriate.
You can present your response in various formats, such as a written article, video, or podcast. Ensure that your response is engaging and interactive, potentially including multimedia elements like images, animations, or interactive graphics. Aim to make your content accessible to a broad audience, avoiding overly technical language or jargon unless necessary.
If using code generation, ensure that all generated text meets the guidelines outlined above and that the output is free from errors or inaccuracies. Test the output to ensure that it conveys the desired information effectively.`,
        explanation: `The optimized prompt improves on the original by providing a more detailed and structured guide on how to approach the task of explaining the history of AI. It offers a clear sequence of topics to be covered, encourages the use of accessible language, and suggests various formats and multimedia elements for the response. It also emphasizes the need for accuracy and error-free output. This makes the task more manageable and ensures that the final output is informative, engaging, and accessible to a broad audience.`
    }
];

export default examples;
