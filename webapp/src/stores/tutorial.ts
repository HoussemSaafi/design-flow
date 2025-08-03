import { defineStore } from 'pinia';
import { Dialog } from 'quasar';
import { logEvent, getAnalytics } from 'firebase/analytics';

import VideoDialog from 'src/components/VideoDialog.vue';

const analytics = getAnalytics();

export interface TutorialVideo {
  url: string;
  title: string;
  description: string;
  image: string;
}

interface State {
  videos: TutorialVideo[];
}

export const useTutorialStore = defineStore('tutorial', {
  state: (): State => {
    return {
      videos: [
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-first-optimize.mp4',
          title: 'how_to_use_optimize_mode',
          description: 'optimize_prompt_description',
          image: 'optimize-prompt.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-streamline-mode.mp4',
          title: 'how_to_use_streamline_mode',
          description: 'streamline_description',
          image: 'streamline.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-template.mp4',
          title: 'how_to_use_templates',
          description: 'templates_description',
          image: 'make-template.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-reverse-engineer.mp4',
          title: 'how_to_reverse_engineer_prompt_from_image',
          description: 'upload_image_get_prompt',
          image: 'reverse-image.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-arena.mp4',
          title: 'how_to_compare_multiple_models',
          description: 'arena_description_v1',
          image: 'arena-mode.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/05/promptperfect-upload-csv.mp4',
          title: 'how_to_upload_prompt_as_csv',
          description: 'upload_csv_tooltip',
          image: 'csv-upload.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/06/promptperfect-fewshot.mp4',
          title: 'how_to_build_fewshot_prompt',
          description: 'home_fewshot_description',
          image: 'fewshot.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/06/promptperfect-paas-1.mp4',
          title: 'how_to_deploy_prompt_as_service',
          description: 'deploy_prompt_as_service_description',
          image: 'paas.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/07/promptperfect-functions.mp4',
          title: 'how_to_use_functions',
          description: 'functions_description',
          image: 'functions.svg'
        },
        {
          url: 'https://jina-ai-gmbh.ghost.io/content/media/2023/09/promptperfect-database2.mp4',
          title: 'how_to_use_database',
          description: 'database_description',
          image: 'database.svg'
        }
      ],
    }
  },

  actions: {
    async openVideo(video?: TutorialVideo) {
      if (!video) {
        return;
      }

      Dialog.create({
        component: VideoDialog,
        componentProps: {
          videoSrc: video.url,
          title: video.title,
          description: video.description,
        }
      });

      logEvent(analytics, 'PP_watch_tutorial', {
        tutorial: video.title,
      });
    }
  }
});
