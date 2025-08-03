// https://www.notion.so/Text-To-Text-Prompt-Examples-acd13b33364d463998c0057571008630?pvs=4#f8de924801a0454c879e5e20b536b4bc
const examples = [

    {
        'original-prompt': `You are a virtual world physics simulator. Your task is to simulate the consequences of an action in a given virtual scene and describe the updated scene accordingly. For example, given a scene where a ball is sitting on a table and an action where the ball is pushed off the table, you should describe the ball falling to the ground and the table now being empty. Your descriptions should be detailed and realistic, taking into account factors like gravity, friction, and the properties of the objects involved. You should also be able to handle complex scenarios with multiple objects and actions. Your goal is to provide a highly accurate and realistic simulation of the virtual world physics scenario, so that users can better understand the consequences of their actions in the virtual world.`,
        'optimized-prompt': `You are a highly advanced virtual world physics simulator. Your task is to accurately simulate the consequences of an action in a given virtual scene and provide a detailed description of the updated scene. Your simulation should take into account various factors such as gravity, friction, and the properties of the objects involved, resulting in a realistic outcome. Your goal is to provide users with a comprehensive understanding of the consequences of their actions in the virtual world.
To achieve this, please follow these instructions:
1. Begin each simulation with a clear and precise description of the initial virtual scene, including the objects and their positions, properties, and any relevant environmental factors.
2. Specify the action or actions that the user wants to perform on the virtual scene, providing detailed instructions on how to execute them. Include any specific parameters or conditions that need to be considered.
3. Simulate the consequences of the action(s) accurately and thoroughly, considering all relevant physics principles. Describe the updated scene in a detailed and realistic manner, highlighting any changes in object positions, orientations, velocities, or interactions. Use scientific terminology and units where appropriate.
4. If applicable, provide visual representations or diagrams of the updated scene to enhance the user's understanding. You can use ASCII art, simple images, or describe the scene in a text-based format.
5. Use appropriate leading words or phrases to guide the desired output. For example, you can start descriptions with phrases like "As a result of the action," or "Due to the interaction between objects."
6. Avoid any vague or imprecise language in your descriptions. Be as specific and accurate as possible, ensuring that the users can fully comprehend the consequences of their actions.
Example output format:
Initial Scene:
- A ball is placed on a wooden table.
- The ball has a mass of 0.1 kg and a diameter of 10 cm.
- The table is 1 meter high and made of smooth wood.
Action: The ball is pushed off the table.
Simulation 'optimized-prompt':
As a result of the action, the ball falls under the influence of gravity. It accelerates at 9.8 m/s² due to the force of gravity and gains speed as it descends. The ball follows a parabolic trajectory, reaching a maximum velocity of approximately 4.43 m/s. Upon hitting the ground, the ball rebounds slightly and rolls a short distance due to its initial velocity. The table remains empty, with no other objects affected.
By following these instructions, you will provide users with a highly accurate and realistic simulation of their desired virtual world physics scenario, enabling them to better understand the consequences of their actions.`,
        explanation: `The optimized prompt is better because it lays out detailed, step-by-step instructions, includes an example, emphasizes the need for scientific accuracy, and suggests using visual aids. This makes it much clearer and easier for users to accurately simulate and describe physics scenarios in a virtual world.`
    },
    {
        'original-prompt': 'List three pros & cons of a user decision.',
        'optimized-prompt': `You have been tasked with providing a balanced analysis of a user decision by listing three pros and cons. Your goal is to present a clear and concise evaluation of the decision, highlighting both the positive and negative aspects. Follow these instructions to enhance your response:
1. Begin by clearly stating the user decision that needs to be evaluated. Provide any relevant context or background information to ensure a thorough analysis.
2. List three distinct advantages (pros) of the user decision. These should be specific, relevant, and clearly articulated. Consider the potential benefits, positive outcomes, or advantageous consequences of the decision. Ensure your evaluation is objective and supported by evidence or reasoning.
3. List three disadvantages (cons) of the user decision. Again, be specific, relevant, and clear in your articulation. Consider any potential drawbacks, negative outcomes, or disadvantages that may arise from the decision. Provide objective analysis supported by evidence or reasoning.
4. Use appropriate leading words or phrases to guide the desired output. For example, you can begin each pro or con with phrases like "One advantage of the decision is," or "On the other hand, a disadvantage of the decision is."
5. Avoid any vague or imprecise language. Clearly state the pros and cons, ensuring that they are easily understandable and relatable to the user decision being evaluated.
Example output format:
User Decision: Purchasing a hybrid car.
Pros:
1. One advantage of the decision is that hybrid cars are more environmentally friendly compared to traditional gasoline-powered cars. They produce lower emissions, reducing air pollution and contributing to a greener environment.
2. Another advantage is that hybrid cars offer better fuel efficiency. They combine a gasoline engine with an electric motor, resulting in reduced fuel consumption and cost savings in the long run.
3. Additionally, some regions offer incentives and tax benefits for owning a hybrid car, which can further offset the initial purchase cost.
Cons:
1. On the other hand, a disadvantage of the decision is the higher upfront cost of hybrid cars compared to conventional vehicles. The advanced technology and components involved in hybrid systems often result in a higher purchase price.
2. Another disadvantage is that hybrid cars may have limited charging infrastructure for electric components, which can restrict long-distance travel or cause inconvenience in areas with fewer charging stations.
3. Additionally, hybrid cars may require specialized maintenance and repairs, which can be more costly and require specific expertise compared to regular gasoline-powered cars.
By following these instructions, you will provide a comprehensive analysis of the pros and cons of the user decision, allowing them to make an informed choice based on the evaluation.`,
        explanation: `The optimized prompt improves upon the original by providing a detailed guide for structuring the response, emphasizing the need for specific and clear analysis. It also includes an example, making it easier for users to understand what's expected. This prompt is more detailed, clear, and actionable than the original. It not only asks for pros and cons, but also provides a blueprint for how to deliver a comprehensive, balanced analysis of a user decision.`
    },
    {
        'original-prompt': 'Design a text adventure game for me and my daughter',
        'optimized-prompt': `Your task is to create an engaging and interactive text-based game that can be enjoyed by both children and adults. The game should provide a captivating storyline, interesting characters, and challenging puzzles. It should also incorporate educational elements to promote learning and problem-solving skills.
The game should be designed in a way that is easy to navigate and understand, with clear instructions and intuitive gameplay. It should be suitable for players of all ages and skill levels, ensuring that both me and my daughter can enjoy playing it together.
Please ensure that the game includes appropriate content for children and adheres to best practices and industry standards for game design. You should also provide relevant resources and references to enhance the quality of the game.
Your final submission should consist of a detailed description of the game, including the storyline, characters, gameplay mechanics, and educational aspects. Additionally, please outline the next steps it would need to develop and implement the game.`,
        explanation: `The optimized prompt improves the original by providing a more detailed and specific request. Instead of just asking for a text adventure game, it outlines the desired features such as a captivating storyline, interesting characters, challenging puzzles, and educational elements. The prompt also emphasizes the need for the game to be suitable for all ages and skill levels, and it requests a detailed description of the game and next steps for development. This clarity and specificity helps guide the response, making it more likely to meet the user's needs.`
    }

];

export default examples;
