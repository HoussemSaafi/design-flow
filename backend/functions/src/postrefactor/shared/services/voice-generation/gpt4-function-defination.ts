import { ChatGPTFunctionDescriber } from '../common-llm/gpt-35';

export const OBJECT_SUBJECT_FUNCTION: ChatGPTFunctionDescriber = {
  name: 'log',
  description: 'log subjects and objects',
  parameters: {
    type: 'object',
    properties: {
      objects: {
        description: 'The objects in the scene',
        type: 'array',
        items: {
          type: 'string',
          description: 'The name of the object',
        }
      },
      subjects: {
        description: 'The subjects in the description of a scene - usually people, creatures or animals',
        type: 'array',
        items: {
          type: 'string',
          description: 'The name of the subject',
        }
      },
    },
    required: ['objects', 'subjects'],
  }
};

export const CHARACTER_DESCRIPTION_FUNCTION: ChatGPTFunctionDescriber = {
  name: 'log',
  description: 'log character information',
  parameters: {
    type: 'object',
    properties: {
      location: {
        description: 'The description of the location',
        type: 'string',
      },
      characters: {
        description: 'Main characters described in the scene.',
        type: 'array',
        items: {
          type: 'object',
          properties: {
            name: {
              type: 'string',
              description: 'The fictional made up name of the character like "Florian", "慧" or "Elizabeth"',
            },
            physical_appearance: {
              type: 'string',
              description: 'The physical appearance of the character',
            },
            role: {
              type: 'string',
              enum: ['Girl', 'Boy', 'YoungAdultFemale', 'YoungAdultMale', 'OlderAdultFemale',
                'OlderAdultMale', 'SeniorFemale', 'SeniorMale'],
              description: 'The role of the character',
            },
            personality_traits: {
              type: 'string',
              description: 'Details about the character\'s personality, including attitudes, behaviors, likes, dislikes, fears, and other personality traits.',
            },
            desire: {
              type: 'string',
              description: 'The motivation and goals of the character.',
            },
            unique_flaws: {
              type: 'string',
              description: 'The unique disabilities of the character',
            },
          }
        }
      },
      relationships: {
        description: 'The relationships between the characters',
        type: 'array',
        'items': {
          type: 'string',
          description: 'The relationship the first character has with the second character. For example: "<name_of_character_1>_<name_of_character_2>:..."',
        }
      }
    }
  }
};

export const VOICE_ITEM_FUNCTION: ChatGPTFunctionDescriber = {
  name: 'getVoiceItem',
  description: 'log voice configuration based on a text for SSML',
  parameters: {
    type: 'object',
    properties: {
      name: {
        description: 'the voice name will be used, should be ShortName of one of the given voices',
        type: 'string',
      },
      role: {
        description: 'The speaking role-play. The voice can imitate a different age and gender, but the voice name isn\'t changed. For example, a male voice can raise the pitch and change the intonation to imitate a female voice, but the voice name won\'t be changed. It should be one of the given roles, like "Girl", "YoungAdultMale" or "SeniorFemale"',
        type: 'string',
      },
      content: {
        description: "the real text to be spoken which is extracted from the original text",
        type: 'string',
      },
      style: {
        description: 'The voice-specific speaking style. You can express emotions like cheerfulness, empathy, and calm. You can also optimize the voice for different scenarios like customer service, newscast, and voice assistant. It should be one of the given tones, like "cheerful", "depressed" or "serious" and match the content.',
        type: 'string',
      },
      styleDegree: {
        description: 'The intensity of the speaking style. You can specify a stronger or softer style to make the speech more expressive or subdued. The range of accepted values are: 0.01 to 2 inclusive. The default value is 1, which means the predefined style intensity. The minimum unit is 0.01, which results in a slight tendency for the target style. A value of 2 results in a doubling of the default style intensity. It should be suitable for the content.',
        type: 'number',
      }
    }
  },
};