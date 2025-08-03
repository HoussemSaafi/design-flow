import axios from 'axios';
import { SecretExposer } from '../postrefactor/shared';

async function getChatMessages(uid: string, chatId: string) {
    //TODO: prevent chat being leaked by checking againsts the existings chat id of this user
    if (!chatId) {
        return [];
    }
    return await fetchChats(chatId);
}

async function fetchChats(chatId: string) {

    const apiUrl = 'https://api.chat.jina.ai/v1/chats';

    try {
        const response = await axios.get(`${apiUrl}/${chatId}`, {
            headers: {
                'Authorization': `Bearer ${new SecretExposer().JINA_CHAT_API_KEY}`
            }
        });
        return response.data;
    } catch (error) {
        console.error(error);
    }

}

export { getChatMessages };