const usKeyboardRegex = /^[\w\s.,?!:;"'()\-0-9`~!@#$%^&*()_+-={}\[\]|\\:;"'<>,.?\/\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]+$/u

export function looksLikeEnglishAndMayContainEmoji(text?: string) {
    if (!text) {
        if (text === '') {
            return true;
        }

        return false;
    }

    return usKeyboardRegex.test(text)
}