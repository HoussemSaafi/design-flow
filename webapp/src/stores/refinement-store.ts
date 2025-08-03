import { httpsCallable } from 'firebase/functions';
import { defineStore } from 'pinia';
import { functions } from '../fb';
import mapKeyValueFromArray from '../utils/mapKeyValueFromArray';
import { userSettings } from './user-store';
import { supportedModels } from './prompts';

type QuestionAndAnswerProps = {
  questions: string[];
  defaultAnswers: string[];
};

type RefinementResponseProps = {
  questionsAndAnswers: QuestionAndAnswerProps;
  refinedPrompt: string;
  refinedPromptResponse: string;
};

interface State {
  originalPrompt: string;
  questionsAndAnswers: Record<string, string>;
  questionsAndAnswersFields: string[];
  refinedPrompt: string;
  isLoading: boolean;
}

export const useRefinementStore = defineStore('refine', {
  state: (): State => ({
    originalPrompt: '',
    questionsAndAnswers: {},
    questionsAndAnswersFields: [],
    refinedPrompt: '',
    isLoading: false,
  }),
  actions: {
    async refine(prompt: string, answers: string[]) {

      const requestQAndA: RefinementResponseProps['questionsAndAnswers'] = {
        questions: [],
        defaultAnswers: []
      };

      const inputQuestions = Object.keys(this.questionsAndAnswers).length;
      const curStep = userSettings.value.stepHistoryIndex;

      if (answers && answers.length && inputQuestions) {
        requestQAndA.defaultAnswers = [...answers];
        requestQAndA.questions = Object.keys(this.questionsAndAnswers);
      }

      this.isLoading = true;
      try {
        const selectedModel = userSettings.value.stepHistory[curStep].draftRequest.targetModel;
        const modality = supportedModels.find((model) => model.name === selectedModel)?.modality;
        const refinePrompt = httpsCallable<unknown, RefinementResponseProps>(functions, 'refinePrompt');
        const { data: { questionsAndAnswers, refinedPrompt } } = await refinePrompt({
          prompt,
          questionsAndAnswers: requestQAndA,
          model: {
            name: selectedModel,
            modality
          }
        });
        this.questionsAndAnswers = mapKeyValueFromArray(questionsAndAnswers.questions, questionsAndAnswers.defaultAnswers);
        userSettings.value.stepHistory[curStep].draftRequest.refinement = this.questionsAndAnswers;
        this.refinedPrompt = refinedPrompt;
      } catch (error: any) {
        console.error(error);
        this.notifyError(error.message);
      } finally {
        this.isLoading = false;
      }
    },
  }
});
