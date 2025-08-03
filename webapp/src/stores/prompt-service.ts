import { userSettings } from 'stores/user-store';
import { httpsCallable } from 'firebase/functions';
import { collection, query, getDocs, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import {functions, db, auth, apiBaseUrl} from 'src/fb';
import { defineStore } from 'pinia';
import { PromptServiceResponse, PromptServiceRequest } from 'src/types/prompt-service';
import { Notify } from 'quasar';

export const usePromptServiceStore = defineStore('promptService', {
  state: () => ({
    updatingPromptServices: {} as Record<string, boolean>,
    results: {} as Record<string, string[]>,
    isNameExisting: false,
  }),

  getters: {
  },

  actions: {
    setUpdatingPromptServices (id: string, value: boolean) {
      this.updatingPromptServices[id] = value;
    },

    async checkNameExisting(value: string) {
      const name = value.trim();
      if (!auth.currentUser || !name) {
        this.isNameExisting = false;
      } else {
        const result = query(collection(db, 'promptAAS'), where('uid', '==', auth.currentUser.uid), where('name', '==', name));
        const snapshot = await getDocs(result);
        this.isNameExisting = snapshot.size > 0;
      }
      return this.isNameExisting;
    },

    async createPromptService(prompt: PromptServiceRequest, done?: any) {
      prompt.isBusy = true;

      const promptRequest: PromptServiceRequest = {
        prompt: prompt.prompt,
        model: prompt.model,
        available: prompt.available,
        openToPublic: prompt.openToPublic,
        modelParameters: prompt.modelParameters??{},
        language: prompt.language,
        name: prompt.name?.trim(),
        recording: prompt.recording,
      };


      try {
        // connectFunctionsEmulator(functions, "localhost", 5001);
        const fn = httpsCallable(functions, 'createPromptAAS', {timeout: 240 * 1000});
        const result = await fn(promptRequest)

        const data = result.data as { data: PromptServiceResponse };
        if (done) {
          done(data.data);
        } else {
          userSettings.value.promptServices.unshift(data.data);
        }
      } catch(error: any) {
        prompt.error = error;
        this.notifyError(error.message);
        throw error;
      }finally {
        prompt.isBusy = false;
      }
    },

    async getPromptServiceRunStatistics () {
      if (!auth.currentUser) {
        return;
      }

      const result = query(collection(db, 'promptAAS'), where('uid', '==', auth.currentUser.uid));
      const snapshot = await getDocs(result);

      let totalRuns = 0;
      snapshot.docs.forEach(doc => {
        const data = doc.data() as PromptServiceResponse;
        totalRuns += data.timesRan;
      });

      userSettings.value.promptServiceRunStatistics = totalRuns;
    },

    // For dialog part to use
    async updatePromptServiceOpenToPublic(prompt: any) {
      const promptId = prompt._id || prompt.id;
      promptId && this.setUpdatingPromptServices(promptId, true);
      const promptRequest = {
        id: promptId,
        openToPublic: prompt.openToPublic,
      };

      try {
        const fn = httpsCallable(functions, 'patchSinglePromptAAS', {timeout: 240 * 1000});
        const result = await fn(promptRequest)
        const data = result.data as { data: PromptServiceResponse };
        return data;
      } catch(error: any) {
        prompt.error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        this.setUpdatingPromptServices(promptId, false);
      };
    },

    async updatePromptService(prompt: any, done?: any) {
      const promptId = prompt._id || prompt.id;
      this.setUpdatingPromptServices(promptId, true);

      const promptRequest = {
        id: promptId,
        prompt: prompt.prompt,
        model: prompt.model,
        available: prompt.available,
        openToPublic: prompt.openToPublic,
        modelParameters: prompt.modelParameters??{},
        recording: prompt.recording,
        name: prompt.name,
      };

      // connectFunctionsEmulator(functions, "localhost", 5001);
      try {
        const fn = httpsCallable(functions, 'patchSinglePromptAAS', {timeout: 240 * 1000});
        const result = await fn(promptRequest)

        const data = result.data as { data: PromptServiceResponse };
        const index = userSettings.value.promptServices.findIndex(item => item._id === promptId);
        userSettings.value.promptServices.splice(index, 1, data.data);
        if (done) {
          done(data.data);
        }
      } catch(error: any) {
        prompt.error = error;
        this.notifyError(error.message);
      } finally {
        this.setUpdatingPromptServices(promptId, false);
      };
    },

    async deletePromptService(promptId: any, done?: any) {
      // connectFunctionsEmulator(functions, "localhost", 5001);
      try {
        const index = userSettings.value.promptServices.findIndex(item => item._id === promptId);
        const fn = httpsCallable(functions, 'deleteSinglePromptAAS', {timeout: 240 * 1000});

        await fn({id: promptId});
        userSettings.value.promptServices.splice(index, 1);
        if (done) {
          done();
        }
      } catch(error: any) {
        this.notifyError(error.message);
      }
    },

    async getPromptService(promptId: string) {
      // connectFunctionsEmulator(functions, "localhost", 5001);
      try {
        const fn = httpsCallable(functions, 'getSinglePromptAAS', {timeout: 240 * 1000});
        const result = await fn({id: promptId});

        const data = result.data as { data: PromptServiceResponse };
        const index = userSettings.value.promptServices.findIndex(item => item._id === promptId);
        userSettings.value.promptServices.splice(index, 1, data.data);
        return data.data;
      } catch(error: any) {
        this.notifyError(error.message);
      }
    },

    async getServicePrompt(serviceId: string) {
      if (!auth.currentUser) {
        return;
      }
      let prompt = '';

      try {
        const data = (await getDoc(doc(db, 'promptAAS', serviceId))).data();
        prompt = data?.prompt;
      } finally {
        return prompt;
      }
    },

    async convertCreditsToQuota(promptId: string, credits: number, done?: any) {
      this.setUpdatingPromptServices(promptId, true);

      // connectFunctionsEmulator(functions, "localhost", 5001);
      try {
        const fn = httpsCallable(functions, 'rechargeSinglePromptAAS', {timeout: 240 * 1000});
        const result = await fn({id: promptId, creditsAmount: credits});

        const data = result.data as { data: PromptServiceResponse };
        const index = userSettings.value.promptServices.findIndex(item => item._id === promptId);
        userSettings.value.promptServices.splice(index, 1, data.data);
        if (done) {
          done();
        }
      } catch(error: any) {
        this.notifyError(error.message);
      } finally {
        this.setUpdatingPromptServices(promptId, false);
      };
    },

    async executePromptService(previewRequest: any, callback?: any, stream?: boolean) {
      previewRequest.isBusy = true;

      let currentTimeout = 0;
      const timeoutStat = setInterval(() => {
        currentTimeout += 1;
      }, 100);
      this.results[previewRequest.id] = [];
      try {
        const url = `${apiBaseUrl}/executePromptAAS/${previewRequest.id}`;
        // const url = `https://executepromptaas-tw6zghuadq-uc.a.run.app/${previewRequest.id}`;
        // const url = 'http://127.0.0.1:5001/prompt-ops/us-central1/executePromptAAS';
        const result = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
            'Authorization': 'Bearer ' + await(auth.currentUser?.getIdToken()) || '',
          },
          body: JSON.stringify({
            id: previewRequest.id,
            parameters: previewRequest.previewVariables,
          })
        });
        if (result.status !== 200) {
          throw new Error((await result.json()).message);
        }

        const responseHeaders = Object.fromEntries([...result.headers]);
        if (responseHeaders['content-type']?.includes('text/event-stream')) {
          if (result.ok && result.body) {
            previewRequest.timeElapsed = currentTimeout / 10;
            const reader = result.body.getReader();
            const decoder = new TextDecoder();
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;

              const streamData = decoder.decode(value);
              const events = streamData.split('\n\n');

              events.forEach(event => {
                const data = event.replace(/data: /g, '');
                if (data) {
                  if (data.error) {
                    this.notifyError(data.error.toString());
                    return;
                  }
                  this.results[previewRequest.id].push(data);
                }
              });
            }
          }

        } else {
          const data = (await result.json()).data;

          previewRequest.previewResults.after = data;
          previewRequest.timeElapsed = currentTimeout / 10;
        }
        if (callback) {
          callback();
        }
      } catch(error: any) {
        this.notifyError(error.message);
      } finally {
        previewRequest.isBusy = false;
        clearInterval(timeoutStat);
      }
    },

    watchPromptServiceRuns() {
      if (!auth.currentUser) {
        return;
      }

      const result = query(collection(db, 'promptAAS'), where('uid', '==', auth.currentUser.uid));
      return onSnapshot(result, (snapshot) => {
        snapshot.docChanges().forEach((change) => {

          const id = change.doc.id;
          const timesRan = change.doc.data().timesRan;
          const index = userSettings.value.promptServices.findIndex(service => service._id === id);
          const diff = timesRan - userSettings.value.promptServices[index]?.timesRan || 0;
          if (change.type === 'modified' && userSettings.value.promptServices[index] && diff !== 0) {
            userSettings.value.promptServices[index].timesRan = timesRan;
            userSettings.value.promptServices[index].quota = change.doc.data().quota;
            userSettings.value.promptServices[index].lastAccessedAt = change.doc.data().lastAccessedAt;
            userSettings.value.promptServiceRunStatistics = userSettings.value.promptServiceRunStatistics + diff;
          }
        });
      })
    },

    async getPromptServiceHistory(
      serviceId?: string,
      pagination?: any
    ) {
      // connectFunctionsEmulator(functions, "localhost", 5001);
      const { page, rowsPerPage, sortBy, descending, } = pagination || {};
      const sort = descending ? `-${sortBy || 'createdAt'}` : `+${sortBy || 'createdAt'}`;
      try {
        const fn = httpsCallable(functions, 'listMyPromptAASHistory', { timeout: 240 * 1000 });
        const result = await fn({
          sort: sort,
          pageIndex: page || 1,
          pageSize: rowsPerPage || 20,
          serviceId,
        });
        return result.data;
      } catch (error: any) {
        this.notifyError(error.message);
      }
    }
  }
});
