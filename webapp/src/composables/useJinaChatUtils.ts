import { useRouter } from 'vue-router';
import { useChatStore } from '../stores/chat-store';
import { getAnalytics, logEvent } from 'firebase/analytics';

const useJinaChatUtils = () => {

  const router = useRouter();
  const chatStore = useChatStore();
  const analytics = getAnalytics();

  const sendToJCTab = async (prompt: string) => {
    router.push('/chat');
    logEvent(analytics, 'PP_send_to_jinachat');
    await chatStore.sendMessage({ prompt: prompt });
  };

  return {
    sendToJCTab
  };

};

export default useJinaChatUtils;
