import { Prop } from 'civkit';
import { LLMDto, renderExamples } from '../../../shared';
import { PPPrompt } from '../../../../prompts/base';
import Ajv from 'ajv';

const examples = [
    {
        sourceCode: `
import openai
import json

def get_current_weather(location, unit="fahrenheit"):
    """Get the current weather in a given location"""
    weather_info = {
        "location": location,
        "temperature": "72",
        "unit": unit,
        "forecast": ["sunny", "windy"],
    }
    return json.dumps(weather_info)
`,
        output:
        {
            'json_schema': {
                'name': 'get_current_weather',
                'description': 'Get the current weather in a given location',
                'parameters': {
                    'type': 'object',
                    'properties': {
                        'location': {
                            'type': 'string',
                            'description': 'The geological location, e.g. San Francisco, CA, USA',
                        },
                        'unit': {
                            'type': 'string',
                            'enum': [
                                'celsius',
                                'fahrenheit'
                            ]
                        },
                    },
                    'required': [
                        'location'
                    ]
                }
            },
            'pseudo_return_examples': [
                {
                    'location': 'San Francisco, CA, USA',
                    'temperature': '72',
                    'unit': 'fahrenheit',
                    'forecast': [
                        'sunny',
                        'windy'
                    ]
                },
                {
                    'location': 'Haidian, Beijing, China',
                    'temperature': '27',
                    'unit': 'celsius',
                    'forecast': [
                        'rainy',
                        'windy'
                    ]
                },
                {
                    'location': 'Berlin, Berlin, Germany',
                    'temperature': '32',
                    'unit': 'celsius',
                    'forecast': [
                        'sunny',
                        'cloudy'
                    ]
                }
            ]
        },
    },
    {
        sourceCode: `
import { RPCHost } from 'civkit';
import { singleton } from 'tsyringe';
import _ from 'lodash';
import {
    AuthDTO, CloudFunction,
    Logger,
    Param,
} from '../shared';
import { InvoiceLiteControl } from '../services/invoice-lite';


@singleton()
export class InvoiceLiteHost extends RPCHost {
    logger = this.globalLogger.child({ service: this.constructor.name });

    constructor(
        protected globalLogger: Logger,
        protected invoiceLite: InvoiceLiteControl,
    ) {
        super(...arguments);
    }

    override async init() {
        await this.dependencyReady();

        this.emit('ready');
    }

    @CloudFunction()
    async ilPurchase(
        fbAuth: AuthDTO,
        @Param('product', { required: true }) productId: string,
        @Param('productDisplayName') productDisplayName?: string,
        @Param('price') price?: number,
        @Param('priceCurrency') priceCurrency?: string,
    ) {
        const uid = await fbAuth.assertUID();

        const r = await this.invoiceLite.purchase(
            uid, productId, productDisplayName, price, priceCurrency
        );

        return r;
    }

}
`,
        output:
        {
            'json_schema': {
                'name': 'ilPurchase',
                'description': 'Purchase a product',
                'parameters': {
                    'type': 'object',
                    'properties': {
                        'product': {
                            'type': 'string',
                            'description': 'The product ID'
                        },
                        'productDisplayName': {
                            'type': 'string',
                            'description': 'The product display name'
                        },
                        'price': {
                            'type': 'number',
                            'description': 'The product price'
                        },
                        'priceCurrency': {
                            'type': 'string',
                            'description': 'The product price currency'
                        }
                    },
                    'required': [
                        'product'
                    ]
                }
            },
            'pseudo_return_examples': [
                {
                    'status': 'success',
                    'message': 'Purchase successful',
                    'data': {
                        'id': '1234567890',
                        'product': 'product-id',
                        'productDisplayName': 'Product Display Name',
                        'price': 100,
                        'priceCurrency': 'USD',
                        'status': 'success',
                        'message': 'Purchase successful',
                        'createdAt': '2021-09-01T00:00:00.000Z',
                        'updatedAt': '2021-09-01T00:00:00.000Z',
                    }
                },
                {
                    'status': 'success',
                    'message': 'Purchase successful',
                    'data': {
                        'id': '1234567891',
                        'product': 'product-id-2',
                        'productDisplayName': 'Product Display Name',
                        'price': 80,
                        'priceCurrency': 'USD',
                        'status': 'success',
                        'message': 'Purchase successful',
                        'createdAt': '2021-09-02T00:00:00.000Z',
                        'updatedAt': '2021-09-02T00:00:00.000Z',
                    }
                },
                {
                    'status': 'success',
                    'message': 'Purchase successful',
                    'data': {
                        'id': '1234567892',
                        'product': 'product-id-3',
                        'productDisplayName': 'Product Display Name',
                        'price': 100,
                        'priceCurrency': 'CNY',
                        'status': 'success',
                        'message': 'Purchase successful',
                        'createdAt': '2021-09-03T00:00:00.000Z',
                        'updatedAt': '2021-09-03T00:00:00.000Z',
                    }
                }
            ]
        },
    },
];

export class SchemaOutput extends LLMDto {
    @Prop({
        desc: `The JSON Schema of the function. Must be in JSON Schema format.`
    })
    json_schema?: any;

    @Prop({
        desc: `The pseudo return examples of the function. Must be in JSON format.`,
        arrayOf: Object,
    })
    pseudo_return_examples?: any[];
}

export default class SchemaGen extends PPPrompt {

    @Prop()
    override modelOutput!: SchemaOutput;

    @Prop({
        required: true
    })
    sourceCode!: string;

    @Prop()
    sourceCodeLang?: string;

    override renderSystemPrompt() {
        return `You are a programming expert model. You know ${this.sourceCodeLang || 'every'} programming language in great detail.
You will be provided a code snippet of a function as input, ${this.sourceCodeLang ? `in the ${this.sourceCodeLang}` : 'potentially in any'} programming language.
Your job is to analyze source code snippets and output the function information.
You must output the name of the function, the description of the function, the arguments of the function, and predict its returns.

Note:
- The descriptions must not be empty.
- Your output must extend the JSON Schema format described in https://json-schema.org/understanding-json-schema/. However you must not use any referencing features.
- There might be more than one function in the snippet. Some may be in the form of class method.
- You must analyze and pick ONE function that would provide the most significant features to outside of the snippet.
- If the function does not return a value, example returns can be empty list.
- Do NOT wrap your JSON output in any other format such as markdown code block.

Your output must be in JSON Schema format.

Examples:
${renderExamples(examples)}

Important: return only minified JSON response with "json_schema" and "pseudo_return_examples" key
`;
    }

    override renderPrompt() {
        return `Analyze sourcecode below and output the function information.
SourceCode:
${this.sourceCode}`;
    }

    override acceptModelOutput(parsed: typeof this.modelOutput, raw: string) {
        if (!(parsed.json_schema?.name && parsed.json_schema?.description)) {
            throw new Error('json_schema.name and json_schema.description required but not provided.');
        }
        const ajv = new Ajv({ allErrors: true });

        if (!ajv.validateSchema(parsed.json_schema.parameters)) {
            const errors = ajv.errorsText(ajv.errors, { dataVar: 'parameters' });
            throw new Error(`json_schema.parameters is not a valid JSON schema: ${errors}`);
        }

        return super.acceptModelOutput(parsed, raw);
    }

}
