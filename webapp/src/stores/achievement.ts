import { httpsCallable } from 'firebase/functions';
import { defineStore } from 'pinia';
import { logEvent, getAnalytics } from 'firebase/analytics';
import { Notify } from 'quasar';

import { functions } from '../fb';

interface AchievementRecord {
  id: string;
  icon: string;
  achieved: boolean;
  total: number;
  progress: number;
}

interface State {
  achievements: AchievementRecord[];
  unlockAll: boolean;
}

export const useAchievementStore = defineStore('achievement', {
  state: (): State => ({
    achievements: [
      {
        id: 'first-optimize',
        icon: 'cake',
        total: 1,
        progress: 0,
        achieved: false,
      },
      {
        id: '10x-optimize',
        icon: 'replay_10',
        achieved: false,
        progress: 0,
        total: 10,
      },
      {
        id: 'chatgpt-optimize',
        progress: 0,
        total: 1,
        icon: 'question_answer',
        achieved: false,
      },
      {
        id: 'dalle-optimize',
        progress: 0,
        total: 1,
        icon: 'image',
        achieved: false,
      },
      {
        id: 'sd-optimize',
        progress: 0,
        total: 1,
        icon: 'image',
        achieved: false,
      }, {
        id: 'midjourney-optimize',
        progress: 0,
        total: 1,
        icon: 'image',
        achieved: false,
      }, {
        id: 'claude-optimize',
        progress: 0,
        total: 1,
        icon: 'bakery_dining',
        achieved: false,
      },
      {
        id: 'text-davinci-optimize',
        progress: 0,
        total: 1,
        icon: 'text_fields',
        achieved: false,
      },
      {
        id: 'gpt4-optimize',
        progress: 0,
        total: 1,
        icon: 'text_fields',
        achieved: false,
      },
      {
        id: 'lexica-optimize',
        progress: 0,
        total: 1,
        icon: 'image',
        achieved: false,
      },
      {
        id: 'kandinsky-optimize',
        progress: 0,
        total: 1,
        icon: 'image',
        achieved: false,
      },
      {
        id: 'enabled-preview',
        progress: 0,
        total: 10,
        icon: 'preview',
        achieved: false,
      },
      {
        id: 'enabled-multilang',
        progress: 0,
        total: 1,
        icon: 'language',
        achieved: false,
      },
      {
        id: 'enabled-iterations',
        progress: 0,
        total: 1,
        icon: 'repeat',
        achieved: false,
      },
      {
        id: 'enabled-shorten',
        progress: 0,
        total: 1,
        icon: 'short_text',
        achieved: false,
      },
      {
        id: 'enabled-high-quality',
        progress: 0,
        total: 1,
        icon: 'bolt',
        achieved: false,
      },
      {
        id: 'all-achievements',
        icon: 'verified',
        total: 1,
        progress: 0,
        achieved: false,
      }
    ],
    unlockAll: false,
  }),

  getters: {
    // check if all targets are achieved except 'all-achievements'
    allAchieved: (state) => {
      return state.achievements
        .filter((a) => a.id !== 'all-achievements')
        .every((a) => a.achieved);
    },

    getAchievementById: (state) => (id: string) => {
      return state.achievements.filter(item => item.id === id)[0];
    }
  },

  actions: {
    achieve(id: string) {
      if (this.achievements.find((item) => item.id === id)) {
        const achievement = this.achievements.filter(item => item.id === id)[0];
        achievement.achieved = true;
      }

      // check if all achievements are unlocked
      // if all-achievements is not achieved, that means we should show the unlock button for the user to trigger this final achievement
      if (this.getAchievementById('all-achievements').achieved ) {
        this.unlockAll = true;
      }
    },

    async update(id: string) {
      const analytics = getAnalytics();

      const achievement = this.achievements.find(item => item.id === id);
      if (!achievement) {
        console.error(`Achievement ${id} not found`);
        return
      }

      if (!achievement.achieved) {
        achievement.progress += 1;
        if (achievement.progress >= achievement.total) {
          const fn = httpsCallable<
            unknown,
            { givenCreditAmount: number }
          >(functions, 'unlockAchievement');

          try {
            const { data: { givenCreditAmount } } = await fn({ achievementId: achievement.id });

            if (achievement.id === 'all-achievements') {
              this.unlockAll = true;
            }

            logEvent(analytics, 'PP_achievement_unlock', {
              achievementId: achievement.id,
            });

            Notify.create({
              caption: `${this.t('achievement_unlocked')} ${givenCreditAmount} ${this.t('credits')}`,
              message: this.t(achievement.id + '-fancyName'),
              icon: achievement.icon,
              color: 'secondary',
              textColor: 'black',
              actions: [
                this.router ? {
                  label: this.t('see_all'), color: 'black', handler: () => {
                    this.router.push({path: '/billing'});
                  }
                } : {}
              ]
            })
          } catch (e) {
            if (e instanceof Error) {
              if (e.message === 'Achievement already unlocked') {
                return;
              }
            }

            this.notifyError((e as any)?.message ?? '');
          } finally {
            achievement.achieved = true;
          }
        }
      }
    }
  },

  persist: true,
});
