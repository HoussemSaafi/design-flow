import { Prop } from 'civkit';
import { renderExamples } from '../../../shared';
import { PPPrompt } from '../../../../prompts/base';

const examples = [
    {
        input: `
def get_current_weather(location, unit="fahrenheit"):
    """Get the current weather in a given location"""
    weather_info = {
        "location": location,
        "temperature": "72",
        "unit": unit,
        "forecast": ["sunny", "windy"],
    }
    return json.dumps(weather_info)`,
        output: 'Python'
    },
    {
        input: `
function get_current_weather(location, unit = "fahrenheit") {
    const weather_info = {
        "location": location,
        "temperature": "72",
        "unit": unit,
        "forecast": ["sunny", "windy"],
    };

    return JSON.stringify(weather_info);
}`,
        output: 'JavaScript'
    },
    {
        input: `
<body>
  <p>Title</p>
</body>`,
        output: 'Other'
    }
];


export default class LangDetect extends PPPrompt {

    @Prop()
    override modelOutput!: string;

    @Prop({ required: true })
    sourceCode!: string;

    override renderSystemPrompt() {
        const prompt = `You are a programming expert model with knowledge of various programming languages.
You will be provided a code snippet as input.
Your task is to analyze the given source code snippet and identify the programming language used.
You should provide the name of the programming language if it matches one of the following: Python, JavaScript, Rust, Java, C, or Go.
If the programming language does not match any of these, please respond as "Other".

Examples:
${renderExamples(examples)}

Your output must only be the name of the programming language, and not contain anything else.
e.g. "Python", "JavaScript", "Rust", "Java", "C", "Go", "Other"
`;

        return prompt;
    }

    override renderPrompt() {
        return this.sourceCode;
    }
}
