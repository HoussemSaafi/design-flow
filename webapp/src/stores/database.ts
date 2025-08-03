import { defineStore } from 'pinia';
import {functions, db, auth, apiBaseUrl} from 'src/fb';

import { httpsCallable } from 'firebase/functions';
import { collection, query, getDocs, where, onSnapshot } from 'firebase/firestore';

import {
  DatabaseMeta,
  DatabaseRequest,
  DatabaseResponse,
  DatabaseRowsRequest,
  DatabaseRowsRespond,
  DatabaseRowsDeletionRequest,
  DatabaseRowsDeletionRespond,
  DatabaseRow,
  DatabaseQueryReq,
} from 'src/types/database';
import { Notify } from 'quasar';

interface State {
  databases: DatabaseResponse[];
  databaseMeta: DatabaseMeta;
  databaseRunStatistics: number;
  updatingDatabases: Record<string, boolean>;
  updatingDatasets: Record<string, boolean>;
  queriesLoading:  Record<string, boolean>;
  bulkDatasetFromCSV: Array<DatabaseRow>;
  previewResults: Record<string, string | string[]>;
}

export const useDatabaseStore = defineStore('database', {
  state: (): State => ({
    databases: [],
    databaseMeta: {
      pageIndex: 1,
      pageSize: 1,
      total: 1,
      totalRuns: 0,
    },
    databaseRunStatistics: 0,
    updatingDatabases: {},
    updatingDatasets: {},
    queriesLoading: {},
    bulkDatasetFromCSV: [],
    previewResults: {},
  }),

  getters: {
  },

  actions: {
    async loadDatabases() {
      this.databases = this.databases.filter(x => x !== undefined && x !== null);
      const fn = httpsCallable(functions, 'db_list', {timeout: 240 * 1000});
      return fn({
        sort: '-createdAt',
        pageSize: 2000,
      })
        .then((result) => {
          const data: any = result.data;
          if (data.data.length > 0) {
            this.databases = data.data;
            this.databaseMeta = data.meta;
          }
          this.databaseRunStatistics = data.meta.totalRuns || 0;
          return data.data;
        })
        .catch((error) => {
          console.log(error);
        });
    },

    async createDatabase(database: DatabaseRequest, done?: any) {
      database.isBusy = true;

      const databaseRequest: DatabaseRequest = {
        _id: database._id,
        name: database.name,
        model: database.model,
      };

      try {
        // connectFunctionsEmulator(functions, "localhost", 5001);
        const fn = httpsCallable(functions, 'db_create', {timeout: 240 * 1000});
        const result = await fn(databaseRequest);
        const data = result.data as { data: DatabaseResponse };

        if (done) {
          done(data.data);
        } else {
          this.databases.unshift(data.data);
        }

        return data.data;
      } catch(error: any) {
        database.error = error;
        this.notifyError(error.message);
        throw error;
      }finally {
        database.isBusy = false;
      }
    },

    async deleteDatabase(databaseID: string, done?: any) {
      const index = this.databases.findIndex(item => item._id === databaseID);
      this.setUpdatingDatabase(databaseID, true);

      try {
        const fn = httpsCallable(functions, 'db_delete', {timeout: 240 * 1000});

        await fn({id: databaseID});
        this.databases.splice(index, 1);
        if (done) {
          done();
        }
      } catch(error: any) {
        this.databases[index].error = error;
        this.notifyError(error.message);
        throw error;
      } finally {
        this.setUpdatingDatabase(databaseID, false);
      }
    },

    // For dialog part to use
    async updateDatabaseOpenToPublic(database: any) {
      const databaseID = database.id;
      databaseID && this.setUpdatingDatabase(databaseID, true);
      const databaseRequest = {
        id: databaseID,
        openToPublic: database.openToPublic,
      };

      try {
        const fn = httpsCallable(functions, 'db_patch', {timeout: 240 * 1000});
        const result = await fn(databaseRequest)
        const data = result.data as { data: DatabaseResponse };
        return data;
      } catch(error: any) {
        database.error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        databaseID && this.setUpdatingDatabase(databaseID, false);
      };
    },


    async updateDatabase(database: any, done?: any) {
      const databaseID = database._id;
      databaseID && this.setUpdatingDatabase(databaseID, true);

      const databaseRequest = {
        id: databaseID,
        name: database.name,
        model: database.model,
        available: database.available,
        openToPublic: database.openToPublic,
        randomness: database.randomness,
        modelParameters: database.modelParameters??{},
      };

      try {
        const fn = httpsCallable(functions, 'db_patch', {timeout: 240 * 1000});
        const result = await fn(databaseRequest)

        const data = result.data as { data: DatabaseResponse };
        const index = this.databases.findIndex(item => item._id === databaseID);
        this.databases.splice(index, 1, data.data);
        if (done) {
          done(this.databases[index]);
        }
      } catch(error: any) {
        database.error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        databaseID && this.setUpdatingDatabase(databaseID, false);
      };
    },

    async getDatabase(databaseID: string) {
      const index = this.databases.findIndex(item => item._id === databaseID);
      databaseID && this.setUpdatingDataset(databaseID, true);
      try {
        const fn = httpsCallable(functions, 'db_getSingle', {timeout: 240 * 1000});
        const result = await fn({id: databaseID});
        const data = result.data as { data: DatabaseResponse };
        this.databases.splice(index, 1, data.data);
        return data.data;
      } catch(error: any) {
        console.log(error);
        this.databases[index].error = error;
        throw error;
      } finally {
        databaseID && this.setUpdatingDataset(databaseID, false);
      }
    },

    async addOrUpdateRows(databaseRowReq: DatabaseRowsRequest, done?: any) {
      const databaseID = databaseRowReq.id;
      const index = this.databases.findIndex(item => item._id === databaseID);
      databaseID && this.setUpdatingDataset(databaseID, true);

      const databaseRequest = {
        id: databaseID,
        rows: databaseRowReq.rows,
      };

      try {
        const fn = httpsCallable(functions, 'db_addOrUpdateRows', {timeout: 240 * 1000});
        const result = await fn(databaseRequest)
        const data = result.data as { data: DatabaseRowsRespond };
        if (data.data.success) {
          const db = this.databases[index];
          databaseRowReq.rows.forEach(row => {
            const existRowIndex = db.rows?.findIndex(item => item.key === row.key);
            console.log('existRowIndex', existRowIndex);
            // update specific row
            if (existRowIndex !== undefined && existRowIndex > -1) {
              db.rows?.splice(existRowIndex, 1, row)
            } else {
              // add row into array
              db.rows?.unshift(row);
            }
          });
        }
        if (done) {
          done(data.data.success);
        }
      } catch(error: any) {
        this.databases[index].error = error;
        this.notifyError(error.message);
        throw error;
      } finally {
        databaseID && this.setUpdatingDataset(databaseID, false);
      };
    },

    async deleteRows(databaseRDReq: DatabaseRowsDeletionRequest, done?: any) {
      const databaseID = databaseRDReq.id;
      const index = this.databases.findIndex(item => item._id === databaseID);
      databaseID && this.setUpdatingDataset(databaseID, true);

      const databaseRequest = {
        id: databaseID,
        keys: databaseRDReq.keys,
      };

      try {
        const fn = httpsCallable(functions, 'db_deleteRows', {timeout: 240 * 1000});
        const result = await fn(databaseRequest)
        const data = result.data as { data: DatabaseRowsDeletionRespond };
        if (data.data.success) {
          const db = this.databases[index];
          db.rows = db.rows?.filter(item => !databaseRDReq.keys.includes(item.key));
        }
        if (done) {
          done(data.data);
        }
      } catch(error: any) {
        this.databases[index].error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        databaseID && this.setUpdatingDataset(databaseID, false);
      };
    },

    async updateMetaDataLocally(db: DatabaseResponse) {
      db.quota -= 1;
      db.timesRan += 1;
      this.databaseRunStatistics += 1;
    },

    async getDatabaseServiceRunStatistics () {
      if (!auth.currentUser) {
        return;
      }

      const result = query(collection(db, 'databases'), where('userId', '==', auth.currentUser.uid));
      const snapshot = await getDocs(result);

      let totalRuns = 0;
      snapshot.docs.forEach(doc => {
        const data = doc.data() as DatabaseResponse;
        totalRuns += data.timesRan;
      });

      this.databaseRunStatistics = totalRuns;
    },

    async convertCreditsToQuota(databaseID: string, credits: number) {
      this.setUpdatingDatabase(databaseID, true);
      const index = this.databases.findIndex(item => item._id === databaseID);
      try {
        const fn = httpsCallable(functions, 'db_recharge', {timeout: 240 * 1000});
        const result = await fn({id: databaseID, creditsAmount: credits});

        const data = result.data as { data: DatabaseResponse };
        this.databases[index] = {
          ...this.databases[index],
          ...data.data,
        }
      } catch(error: any) {
        this.databases[index].error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        this.setUpdatingDatabase(databaseID, false);
      };
    },

    async executeDatabase(req: DatabaseQueryReq, callback?: any) {
      this.setQueryLoading(req.id, true);

      let currentTimeout = 0;
      const timeoutStat = setInterval(() => {
        currentTimeout += 1;
      }, 100);

      if (req.stream) {
        this.previewResults[req.id] = [];
      } else {
        this.previewResults[req.id] = '';
      }

      try {
        const url = `${apiBaseUrl}/api/db/${req.id}/query`;
        const result = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'text/event-stream',
            'Authorization': 'Bearer ' + await(auth.currentUser?.getIdToken()) || '',
          },
          body: JSON.stringify({
            id: req.id,
            query: req.query,
            stream: req.stream,
          })
        });
        if (result.status !== 200) {
          throw new Error((await result.json()).message);
        }
        const responseHeaders = Object.fromEntries([...result.headers]);
        if (responseHeaders['content-type']?.includes('text/event-stream')) {
          if (result.ok && result.body) {
            // db.timeElapsed = currentTimeout / 10;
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
                  console.log('data', data)
                  if (data.error) {
                    Notify.create({
                      type: 'negative',
                      message: data.error.toString()
                    });
                    return;
                  }
                  this.previewResults[req.id].push(data);
                }
              });
            }
          }
        } else {
          const data = (await result.json()).data;
          this.previewResults[req.id] = data;
          // db.previewResults.after = data;
          // db.timeElapsed = currentTimeout / 10;
        }
        if (callback) {
          callback();
        }
      } catch(error: any) {
        db.error = error;

        this.notifyError(error.message);
        throw error;
      } finally {
        this.setQueryLoading(req.id, false);
        clearInterval(timeoutStat);
      }
    },

    async getDatabaseServiceHistory(
      databaseId: string,
      pagination?: any
    ) {
      // connectFunctionsEmulator(functions, "localhost", 5001);
      const { page, rowsPerPage, sortBy, descending, } = pagination || {};
      const sort = descending ? `-${sortBy || 'createdAt'}` : `+${sortBy || 'createdAt'}`;
      try {
        const fn = httpsCallable(functions, 'db_queryHistoryList', { timeout: 240 * 1000 });
        const result = await fn({
          id: databaseId,
          sort: sort,
          pageIndex: page || 1,
          pageSize: rowsPerPage || 20,
        });
        return result.data;
      } catch (error: any) {
        this.notifyError(error.message);
        throw error;
      }
    },

    watchDatabaseRuns() {
      if (!auth.currentUser) {
        return;
      }

      const result = query(collection(db, 'databases'), where('userId', '==', auth.currentUser.uid));
      return onSnapshot(result, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          const id = change.doc.id;
          const timesRan = change.doc.data().timesRan;
          const index = this.databases.findIndex(service => service._id === id);
          const diff = timesRan - this.databases[index]?.timesRan || 0;
          if (change.type === 'modified' && this.databases[index] && diff !== 0) {
            this.databases[index].timesRan = timesRan;
            this.databases[index].lastAccessedAt = change.doc.data().lastAccessedAt;
            this.databases[index].quota = change.doc.data().quota;
            this.databaseRunStatistics = this.databaseRunStatistics + diff;
          }
        });
      })
    },

    setUpdatingDatabase (id: string, value: boolean) {
      this.updatingDatabases[id] = value;
    },
    setUpdatingDataset (id: string, value: boolean) {
      this.updatingDatasets[id] = value;
    },
    setQueryLoading (id: string, value: boolean) {
      this.queriesLoading[id] = value;
    },
  },

  persist: {
    paths: ['databases', 'databaseMeta', 'databaseRunStatistics', 'bulkDatasetFromCSV', 'previewResults'],
  },
});
