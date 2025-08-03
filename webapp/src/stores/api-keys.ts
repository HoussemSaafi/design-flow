import { httpsCallable } from 'firebase/functions';
import {functions } from 'src/fb';
import { defineStore } from 'pinia';
import { APIKey } from 'src/types/api-key';
import { Notify } from 'quasar';

export const useApiKeysStore = defineStore('apiKeys', {
  state: () => ({
    apiKeys: [] as APIKey[],
    loading: false,
    saving: false,
    updatingKeys: {} as { [key: string]: boolean },
    deletingKeys: {} as { [key: string]: boolean },
  }),

  getters: {
  },

  actions: {

    async generateKey(name: string) {
      this.saving = true;
      try {
        const payload = name.trim() || 'Secret key';
        const fn = httpsCallable(functions, 'apiKey_generate', {timeout: 240 * 1000});
        const result = await fn({ name: payload });

        const data = result as { data: APIKey };
        return data.data;
      } catch(error: any) {
        console.log(error);
        Notify.create({
          message: error.message,
          caption: this.t('server_error'),
          color: 'negative',
          icon: 'error',
        });
        throw error;
      } finally {
        this.saving = false;
      }
    },

    async updateKey(id: string, name: string) {
      this.updatingKeys[id] = true;
      try {
        const fn = httpsCallable(functions, 'apiKey_updateName', {timeout: 240 * 1000});
        await fn({
          id,
          name,
        });

      } catch(error: any) {
        console.log(error);

        Notify.create({
          message: error.message,
          caption: this.t('server_error'),
          color: 'negative',
          icon: 'error',
        });
        throw error;
      } finally {
        this.updatingKeys[id] = false;
      };
    },

    async deleteKey(id: string) {
      this.deletingKeys[id] = true;
      try {
        const index = this.apiKeys.findIndex(item => item.id === id);
        const fn = httpsCallable(functions, 'apiKey_delete', {timeout: 240 * 1000});

        await fn({ id });
        this.apiKeys.splice(index, 1);
      } catch(error: any) {
        console.log(error);

        Notify.create({
          message: error.message,
          caption: this.t('server_error'),
          color: 'negative',
          icon: 'error',
        });
        throw error;
      } finally {
        this.deletingKeys[id] = false;
      }
    },

    async listKeys() {
      this.loading = true;
      try {
        const fn = httpsCallable(functions, 'apiKey_list', {timeout: 240 * 1000});
        const result = await fn({
          sort: '-createdAt',
          pageSize: 2000,
        });

        const data = result as { data: APIKey[] };
        this.apiKeys = data.data?.concat();
        return data.data;
      } catch(error: any) {
        console.log(error);

        Notify.create({
          message: error.message,
          caption: this.t('server_error'),
          color: 'negative',
          icon: 'error',
        });
        throw error;
      } finally {
        this.loading = false;
      }
    },

  }
});
