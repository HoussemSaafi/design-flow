import { defineStore } from 'pinia';
import { useUserStore } from './user-store';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../fb';
import { Notify } from 'quasar';


export enum REACTION {
  // LIKE = 'sentiment_very_satisfied',
  // DISLIKE = 'sentiment_dissatisfied',
  COPY = 'content_copy',
}

export enum FEEDBACK {
  POSITIVE = 'positive',
  NEGATIVE = 'negative',
}

export interface MessageProps {
  id: string;
  content: string;
  images?: string[];
  /**
   * When the chunks exists, means this message is new and it is being typed to the user
   * After all of the content of chunks were showed to the user, chunks will be cleared and be converted to `content`
   */
  chunks?: string[];
  role: 'user' | 'assistant';
  createdAt: Date;
  tokenCount?: number;
  feedback?: FEEDBACK;
}

interface Status {
  /**
   * Loading history messages
   */
  loading: boolean;
  /**
   * Sending messages
   */
  sending: boolean;
  /**
   * Messages is in typing
   */
  typing: boolean;
  /**
   * Chat is pending, including behaviors like: renaming, deleting, exporting, sharing etc.
   */
  pending: boolean;
  /**
   * chat has errors
   */
  hasError: boolean;
}

interface State {
  chatId: string,
  messages: MessageProps[];
  status: Record<string, Status>;
}

export const useChatStore = defineStore('chat', {
  state: (): State => ({
    chatId: '',
    messages: [],
    status: {},
  }),
  actions: {
    resetChatSession() {
      this.messages = [];
      this.chatId = '';
    },
    async getChatMessages() {
      const { user } = useUserStore();

      if (!user) return [];

      try {
        const getMessages = httpsCallable<unknown, MessageProps[]>(functions, 'getChatMessages');
        const messages = (await getMessages(this.chatId)).data;
        this.messages.push(...messages);
      } catch (error) {
        console.error(error);
      }

    },

    async sendMessage(content: { prompt: string, image?: string; }) {

      const { user } = useUserStore();

      if (!user) return [];
      this.messages.push({
        id: `temp${Math.random()}`,
        content: content.prompt,
        role: 'user',
        createdAt: new Date()
      });

      this.messages.push({
        id: 'temp' + Math.random(),
        content: '',
        role: 'assistant',
        createdAt: new Date(),
        chunks: [],
      });

      try {
        const response = await fetch('https://chatcompletion-tw6zghuadq-uc.a.run.app',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
              Authorization: `Bearer ${await user.getIdToken()}`,
            },
            body: JSON.stringify({ chatId: this.chatId ?? '', ...content })
          });

        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let isFirstEvent = true;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const streamData = decoder.decode(value);
            const events = streamData.split('\n');
            const lastIndex = this.messages.length - 1;
            events.forEach(event => {
              if (event.startsWith('data:')) {
                const data = JSON.parse(event.slice(5).trim());
                if (data) {
                  if (data.error) {
                    Notify.create({
                      type: 'negative',
                      message: data.error.toString()
                    });
                    return;
                  }
                  if (isFirstEvent) {
                    this.chatId = data?.choices[0]?.chatId;
                    this.messages[lastIndex - 1].tokenCount = parseInt(data?.choices[0]?.inputTokenCount);
                    isFirstEvent = false;
                  }
                  const content = data?.choices[0]?.delta?.content;
                  if (content) {
                    this.messages[lastIndex]?.chunks?.push(content);
                    this.messages[lastIndex].tokenCount = this.messages[lastIndex].chunks?.length;
                  }
                }
              }
            });
          }
        }
      } catch (error) {
        console.error(error);
      }
    }
  },
  persist: true,
});
