import { useQuasar } from 'quasar';
import { userSettings } from 'src/stores/user-store';
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

export type SpeechRecognitionOptions = {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
};

export function useSpeechRecognition({ continuous, interimResults, maxAlternatives }: SpeechRecognitionOptions) {

  const isUserSpeaking = ref<boolean>(false);
  const isVoiceToTextSupported = ref<boolean>(true);
  const inputNote = ref<string>('');
  const $q = useQuasar();
  const { t } = useI18n();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const SpeechRecognition = window && ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  isVoiceToTextSupported.value = SpeechRecognition ?? false;

  if (isVoiceToTextSupported.value) {
    const recognition: SpeechRecognition = new SpeechRecognition() as SpeechRecognition;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = maxAlternatives;
    recognition.lang = userSettings.value.language;

    const handleListen = () => {
      if (isUserSpeaking.value) {
        recognition.start();
      } else {
        recognition.stop();
      }
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results);

      const sentence = transcript.map((text) => {
        if (text.isFinal) {
          return text[0].transcript.charAt(0).toUpperCase() + text[0].transcript.slice(1);
        }
        return text[0].transcript;
      })
        .join('');

      inputNote.value = sentence;
    };

    recognition.onend = () => {
      inputNote.value = inputNote.value.charAt(0).toUpperCase() + inputNote.value.slice(1);
    };

    recognition.onerror = (event) => {
      $q.notify({
        message: event.error,
        caption: t('chat.speech-to-text-error-caption'),
        color: 'negative',
        icon: 'error',
      });
    };

    watch(isUserSpeaking, () => {
      handleListen();
    });
  }

  const toggle = () => isUserSpeaking.value = !isUserSpeaking.value;

  return {
    toggle,
    isUserSpeaking,
    isVoiceToTextSupported,
    inputNote,
  };
}
