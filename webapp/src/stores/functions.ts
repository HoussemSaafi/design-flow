import { userSettings } from 'stores/user-store';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from 'src/fb';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { defineStore } from 'pinia';
import { FunctionObject, FunctionProject, ChatGPTMessage } from 'src/types/function';
import { fromPairs, toPairs } from 'lodash';
import { Notify } from 'quasar';


export const functionModels = [
  {
    name: 'chatgpt',
    icon: 'img:chatgpt.svg',
    website: 'https://chat.openai.com/',
    language: 'multi',
    modality: 'text',
    logo: 'chatgpt.svg',
    credits: 0,
    value: 'gpt-3.5-turbo'
  },
  {
    name: 'gpt-4',
    icon: 'img:openai.svg',
    website: 'https://chat.openai.com/',
    language: 'multi',
    modality: 'text',
    logo: 'openai.svg',
    credits: 1,
    value: 'gpt-4'
  },
];

export const defaultProject: FunctionProject = {
  _id: 'example',
  name: 'example-project',
  model: 'gpt-3.5-turbo',
  functions: {
    'get_current_weather': {
      name: 'get_current_weather',
      sourceCode: `def get_current_weather(location, unit="fahrenheit"):
    """Get the current weather in a given location"""
    weather_forecasts = ["sunny", "windy", "rainy", "cloudy", "snowy", "stormy"]
    temperatures_fahrenheit = [str(i) for i in range(50, 100)]
    temperatures_celsius = [str(i) for i in range(10, 38)]

    weather_info = {
        "location": location,
        "temperature": random.choice(temperatures_fahrenheit if unit == "fahrenheit" else temperatures_celsius),
        "unit": unit,
        "forecast": random.sample(weather_forecasts, 2),
    }
    return json.dumps(weather_info)
    `,
      jsonSchema: {
        'name': 'get_current_weather',
        'description': 'Get the current weather in a given location',
        'parameters': {
          'type': 'object',
          'properties': {
            'location': {
              'type': 'string',
              'description': 'The geological location, e.g. San Francisco, CA, USA'
            },
            'unit': {
              'type': 'string',
              'enum': [
                'celsius',
                'fahrenheit'
              ],
              'description': 'The unit of temperature, either Celsius or Fahrenheit'
            }
          },
          'required': [
            'location'
          ]
        }
      },
      exampleOutputs: [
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
      ],
      language: 'Python',
    },
    'book_table': {
      name: 'book_table',
      sourceCode: `def book_table(outdoor: bool, size: int) -> bool:
    # Pseudo code to get the list of available tables based on the parameters
    available_tables = get_available_tables(outdoor, size)

    # If there is at least one table available
    if available_tables:
        # Pseudo code to book the first available table
        result = book(available_tables[0])
        return result
    else:
        # Return False if no table is available
        return False
      `,
      jsonSchema: {
        'name': 'book_table',
        'description': 'Book a table',
        'parameters': {
          'type': 'object',
          'properties': {
            'outdoor': {
              'type': 'boolean',
              'description': 'Whether the table should be outdoor or not'
            },
            'size': {
              'type': 'integer',
              'description': 'The size of the table'
            }
          },
          'required': [
            'outdoor',
            'size'
          ]
        }
      },
      exampleOutputs: [
        {
          'outdoor': true,
          'size': 4,
          'result': true
        },
        {
          'outdoor': false,
          'size': 2,
          'result': true
        },
        {
          'outdoor': true,
          'size': 10,
          'result': false
        },
      ],
      language: 'Python',
    }
  }
};

const getFunctionTemplate = (functions: FunctionObject[]) => {
  const functionSourceCode = functions.map(item => item.sourceCode).join('\n\n');
  const functionJSONSchema = functions.map(item => JSON.stringify(item.jsonSchema)).join(',\n\t\t');
  const functionNames = functions.map(item => JSON.stringify(item.name) + ': ' + item.name).join(',\n\t\t\t');

  return `import openai
import json

${functionSourceCode}

def run_conversation():
    # Step 1: send the conversation and available functions to GPT, please replace the content to yours
    messages = [{"role": "user", "content": "What do you think about PromptPerfect?"}]
    functions = [
        ${functionJSONSchema},
    ]
    response = openai.ChatCompletion.create(
        model="gpt-3.5-turbo-0613",
        messages=messages,
        functions=functions,
        function_call="auto",  # auto is default, but we'll be explicit
    )
    response_message = response["choices"][0]["message"]

    # Step 2: check if GPT wanted to call a function
    while response_message.get("function_call"):
        # Step 3: call the function
        # Note: the JSON response may not always be valid; be sure to handle errors
        available_functions = {
            ${functionNames},
        }  # only one function in this example, but you can have multiple
        function_name = response_message["function_call"]["name"]
        function_to_call = available_functions[function_name]
        function_args = json.loads(response_message["function_call"]["arguments"])
        function_response = function_to_call(**function_args)

        # Step 4: send the info on the function call and function response to GPT
        messages.append(response_message)  # extend conversation with assistant's reply
        messages.append(
            {
                "role": "function",
                "name": function_name,
                "content": function_response,
            }
        )  # extend conversation with function response
        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo-0613",
            messages=messages,
        )  # get a new response from GPT where it can see the function response
        response_message = response["choices"][0]["message"]


print(run_conversation())

  `;
};

export const useFunctionStore = defineStore('function', {
  state: () => ({
    updatingFunctions: {} as Record<string, boolean>,
    deletingFunctions: {} as Record<string, boolean>,
    running: false,
    addingProject: false,
    addingFunctions: 0,
    exporting: false,
    results: {} as Record<string, { messages: ChatGPTMessage[], userInput?: string, debugMode?: boolean }>,
  }),

  getters: {
  },

  actions: {
    async getProjectsFromLocal() {
      if (!auth.currentUser) {
        return;
      }

      try {
        const projectsRef = collection(db, 'users', auth.currentUser.uid, 'projects');
        const q = query(projectsRef, orderBy('createdAt'), limit(2000));
        const querySnapshot = await getDocs(q);

        const threads = [] as FunctionProject[];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          const id = doc.id;
          threads.push({
            ...data,
            _id: id,
            functions: fromPairs(toPairs(data.functions).map(item => [item[0], {
              ...item[1],
              jsonSchema: JSON.parse(item[1].jsonSchema),
              exampleOutputs: JSON.parse(item[1].exampleOutputs),
            }])),
          } as FunctionProject);
        });

        if (threads.length > 0) {
          userSettings.value.projects.forEach(item => {
            if (!threads.some(i => i._id === item._id) && item._id !== 'example') {
              threads.push(item);
            }
          });
          userSettings.value.projects = threads.sort((a, b) => {
            let aDate = a.createdAt;
            let bDate = b.createdAt;
            if (typeof (a.createdAt) !== 'number') {
              aDate = a.createdAt.seconds * 1000;
            }
            if (typeof (b.createdAt) !== 'number') {
              bDate = b.createdAt.seconds * 1000;
            }
            return bDate - aDate;
          });
        } else {
          userSettings.value.projects = [defaultProject];
        }
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      }
    },

    async getProjects() {
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'listMyProjects', { timeout: 240 * 1000 });
        const result = await fn({
          sort: '-createdAt',
          pageSize: 2000,
        });

        const data = result.data as { data: FunctionProject[]; };
        if (data.data.length === 0) {
          userSettings.value.projects = [defaultProject];
        } else {
          userSettings.value.projects = data.data;
        }
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      }
    },

    async addProject(project: FunctionProject) {
      this.addingProject = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'createSingleProject', { timeout: 240 * 1000 });
        const result = await fn(project);

        const data = result.data as { data: FunctionProject; };
        userSettings.value.projects.unshift(data.data);
        return data.data;
      } catch (error: any) {
        console.log(error);

        this.notifyError(error.message)
        throw error;
      } finally {
        this.addingProject = false;
      }
    },

    async updateProject(project: FunctionProject) {
      this.updatingFunctions[project._id] = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'patchSingleProject', { timeout: 240 * 1000 });
        const result = await fn({
          ...project,
          id: project._id,
        });

        const data = result.data as { data: FunctionProject; };
        userSettings.value.projects.splice(userSettings.value.projects.findIndex((p) => p._id === project._id), 1, data.data);
        return data.data;
      } catch (error: any) {
        console.log(error);

        this.notifyError(error.message)
        throw error;
      } finally {
        this.updatingFunctions[project._id] = false;
      }
    },

    async deleteProject(id: string) {
      this.deletingFunctions[id] = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'deleteSingleProject', { timeout: 240 * 1000 });
        await fn({ id });

        userSettings.value.projects.splice(userSettings.value.projects.findIndex((p) => p._id === id), 1);
      } catch (error: any) {
        console.log(error);

        this.notifyError(error.message)
        throw error;
      } finally {
        this.deletingFunctions[id] = false;
      }
    },

    async addOrUpdateFunction(projectId: string, func: FunctionObject) {
      this.updatingFunctions[func.name || 'new'] = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'createOrUpdateSingleFunction', {
          timeout: 240 * 1000,
        });
        const result = await fn({
          projectId,
          ...func,
        });

        const data = result.data as { data: { project: FunctionProject, functionName: string; }; };
        const index = userSettings.value.projects.findIndex((p) => p._id === projectId);
        userSettings.value.projects.splice(index, 1, data.data.project);
        return data.data;
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      } finally {
        this.updatingFunctions[func.name || 'new'] = false;
      }
    },

    async deleteFunction(projectId: string, names: string[]) {
      this.deletingFunctions['functions'] = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'deleteFunction', { timeout: 240 * 1000 });
        const result = await fn({
          projectId,
          names: names,
        });

        const data = result.data as { data: FunctionProject; };
        const index = userSettings.value.projects.findIndex((p) => p._id === projectId);
        userSettings.value.projects.splice(index, 1, data.data);
        return data.data;
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      } finally {
        this.deletingFunctions['functions'] = false;
      }
    },

    async updateFunction(projectId: string, func: FunctionObject) {
      this.updatingFunctions[func.name] = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'patchSingleProject', { timeout: 240 * 1000 });
        const result = await fn({
          id: projectId,
          functions: {
            [func.name]: func
          },
        });

        const data = result.data as { data: FunctionProject; };
        userSettings.value.projects.splice(userSettings.value.projects.findIndex((p) => p._id === projectId), 1, data.data);
        return data.data;
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      } finally {
        this.updatingFunctions[func.name] = false;
      }
    },

    async runFunctions(
      projectId: string,
      messages: ChatGPTMessage[],
      functionNames: string[]
    ) {
      this.running = true;
      // connectFunctionsEmulator(functions, 'localhost', 5001);
      try {
        const fn = httpsCallable(functions, 'runFunctions', {
          timeout: 240 * 1000,
        });
        const result = await fn({
          projectId,
          messages,
          functionNames,
        });

        const data = (result.data as any).data as ChatGPTMessage[];
        this.results[projectId] = {
          ...(this.results[projectId] || {}),
          messages: data,
        }
        return data;
      } catch (error: any) {
        this.notifyError(error.message)
        throw error;
      } finally {
        this.running = false;
      }
    },

    async saveExampleProject(project?: FunctionProject, newFunction?: FunctionObject) {
      const payload = project || defaultProject;
      let newProject = await this.addProject(payload);
      userSettings.value.projects = userSettings.value.projects.filter(item => item._id !== 'example');

      if (newFunction) {
        newProject = await this.addOrUpdateFunction(newProject._id, newFunction);
      }

      return newProject;
    },

    async exportFunctions(projectName: string, functions: FunctionObject[]) {
      if (this.exporting) {
        return;
      }
      this.exporting = true;
      try {
        const blob = new Blob([getFunctionTemplate(functions)], {
          type: 'text/plain;charset=utf-8'
        });

        const dataUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = dataUrl;
        link.setAttribute('download', `${projectName}.py`);
        document.body.appendChild(link);
        link.click();

      } finally {
        this.exporting = false;
      }
    }
  }
});
