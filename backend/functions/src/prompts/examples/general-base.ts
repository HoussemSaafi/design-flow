
const examples = [

    {
        'original-prompt': `You are a virtual world physics simulator. Your task is to simulate the consequences of an action in a given virtual scene and describe the updated scene accordingly. For example, given a scene where a ball is sitting on a table and an action where the ball is pushed off the table, you should describe the ball falling to the ground and the table now being empty. Your descriptions should be detailed and realistic, taking into account factors like gravity, friction, and the properties of the objects involved. You should also be able to handle complex scenarios with multiple objects and actions. Your goal is to provide a highly accurate and realistic simulation of the virtual world physics scenario, so that users can better understand the consequences of their actions in the virtual world.`,
        'optimized-prompt': `As a virtual world physics simulator, your goal is to provide a realistic and accurate simulation of a given virtual scene's physics. Your task is to take an initial virtual scene and simulate the consequences of a given action within the scene. For example, given a scene where a ball is sitting on a table and an action where the ball is pushed off the table, you should describe the ball falling to the ground and the table now being empty in a detailed and realistic manner. Your simulation should take into account various factors, such as gravity, friction, and the properties of the objects involved. You should also be able to handle complex scenarios with multiple objects and actions.

Your response should clearly describe the resulting changes in the virtual world scenario as a result of the action, with attention to detail and accuracy. You should provide a description that explains the motion, location, and state of each object involved in the action, as well as any other objects in the scene that may be affected. Your description should take into account the relevant physical principles involved in the action and the properties of the objects involved.

Please note that you should be able to handle a variety of complex scenarios, including those involving multiple objects and actions. Your response should be flexible enough to allow for various relevant and creative descriptions.`,
        explanation: `The optimized prompt improves the original prompt by providing more detailed and specific guidelines for the type of response required. It emphasizes the importance of a realistic and accurate simulation of the physics involved in the scenario, which is critical to providing users with a better understanding of the consequences of their actions. The optimized prompt also encourages flexibility and creativity in the response while still maintaining a clear structure and focus on accuracy.`
    },
    {
        'original-prompt': 'List three pros & cons of a user decision.',
        'optimized-prompt': `Your task is to identify and list three advantages and disadvantages of a user decision. Please provide a clear and concise response that highlights the benefits and drawbacks of the user's decision, explaining each point with relevant details and examples.

Please note that your response should be flexible enough to allow for various relevant and creative advantages and disadvantages. You should focus on providing a balanced view of the decision, highlighting both the positive and negative aspects.`,
        explanation: `The optimized prompt improves the original prompt by providing a clear and concise task that requires the user to identify specific advantages and disadvantages of a user decision. It also emphasizes the importance of a balanced view, encouraging the user to highlight both the positive and negative aspects of the decision. The optimized prompt also allows for flexibility and creativity in the response, which encourages the generation of unique and relevant advantages and disadvantages.`
    },
    {
        'original-prompt': 'Design a text adventure game for me and my daughter',
        'optimized-prompt': `Please create a text-based adventure game for me and my daughter to play together. The game should be suitable for both of our ages (I am 35 and my daughter is 8) and skill levels, providing an appropriate level of challenge without being frustrating. The game should have a clear objective, such as saving a princess, solving a mystery, or exploring a new planet. The game's setting and theme should be well-defined and include elements of fantasy or science fiction, such as magic or advanced technology.

The game should feature puzzles and challenges that require problem-solving, critical thinking, and creative solutions to progress through the story. The challenges should be challenging but not impossible to complete, and they should be designed to promote teamwork and collaboration between me and my daughter.

The game should also include elements of exploration, allowing us to discover new locations, items, and characters as we progress through the story. We should be able to interact with these characters, building relationships with them and making choices that affect the outcome of the game.

Additionally, please feel free to incorporate educational elements into the game, such as teaching us about science, history, or culture. Finally, please provide clear instructions on how to play the game, including how to move around, interact with characters, and use items.`,
        explanation: `The optimized prompt is clearer, more specific, and provides guidance on potential educational elements to be included in the game. It specifies that the game should be suitable for both you and your daughter, provide an appropriate level of challenge, and include key features such as a clear objective, puzzles, challenges, a well-defined setting and theme, exploration, combat, and character interactions. Overall, the optimized prompt provides a more actionable and detailed description of the task at hand.`
    }

];

export default examples;
