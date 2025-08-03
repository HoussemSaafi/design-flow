import {ref} from 'vue';
import {userSettings} from "stores/user-store";


export const findOverlap = (str1, str2) => {
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  let overlap = '';

  for (let i = 1; i <= s1.length; i++) {
    const suffix = s1.substring(s1.length - i); // Take the last i characters of str1
    const prefix = s2.substring(0, i); // Take the first i characters of str2

    if (suffix === prefix) {
      overlap = str2.substring(0, i); // Found an overlap; using the original case from str2 for the overlap
    }
  }
  return overlap;
};

function getCachedKey(modelDescription, partialPrompt) {
  return `${modelDescription}_${partialPrompt}`;
}
export function updateAutoCompletePrompt(modelDescription, partialPrompt, autoCompleteHolder, autoCompleteAllHolders, bypassCache = false) {
  const cacheKey = getCachedKey(modelDescription, partialPrompt);
  const cacheValue = userSettings.value.autoCompleteCache[cacheKey];
  if (!cacheValue) {
    userSettings.value.autoCompleteCache[cacheKey] = [];
  }

  if (!bypassCache && cacheValue) {
    // random take one from cache
    autoCompleteHolder.value = cacheValue[Math.floor(Math.random() * cacheValue.length)];
    if (!autoCompleteAllHolders.value.includes(autoCompleteHolder.value)) {
      autoCompleteAllHolders.value.push(autoCompleteHolder.value);
    }
    return;
  }

  fetch('https://api.promptperfect.jina.ai/1M1odElioKjiE7ciLjB7', {
    headers: {
      'content-type': 'application/json'
    },
    body: JSON.stringify({
      'parameters': {
        'modelName': modelDescription,
        'partialPrompt': partialPrompt
      }
    }),
    method: 'POST'
  })
  .then(resp => {
    if (!resp.ok) {
      throw new Error('Http error: ' + resp.status);
    }
    return resp.json();
  })
  .then(data => {
    let predictCompletion = data.data.trim();

    // If data contains 'sorry' (case-insensitive), set autoCompleteHolder to null.
    if (predictCompletion.toLowerCase().includes('sorry')) {
      autoCompleteHolder.value = '';
      return;
    }

    // Remove surrounding double or single quotes
    if (predictCompletion.startsWith('"') && predictCompletion.endsWith('"') || predictCompletion.startsWith("'") && predictCompletion.endsWith("'")) {
      predictCompletion = predictCompletion.substring(1, predictCompletion.length - 1);
    }

    // Handle the pattern XXX=...
    const patternMatch = predictCompletion.match(/XXX\s?=\s?(['"]?)([^'"]+)\1/);
    if (patternMatch && patternMatch[2]) {
      predictCompletion = patternMatch[2];
    }

    // Remove partialPrompt if it's at the start of the filtered value
    const overlap = findOverlap(partialPrompt, predictCompletion);
    if (overlap) {
      predictCompletion = predictCompletion.substring(overlap.length);
    }

    const autoCompleteValue = `${partialPrompt.trim()} ${predictCompletion.trim()}`;
    autoCompleteHolder.value = autoCompleteValue;
    userSettings.value.autoCompleteCache[cacheKey].push(autoCompleteValue);

    if (!autoCompleteAllHolders.value.includes(autoCompleteHolder.value)) {
      autoCompleteAllHolders.value.push(autoCompleteHolder.value);
    }
  })
  .catch(error => {
    console.error(error);
  });
}
export const languageMap = ref(
  [{
    label: 'Afrikaans',
    value: 'af'
  },
    {
      label: 'Albanian',
      value: 'sq'
    },
    {
      label: 'Amharic',
      value: 'am'
    },
    {
      label: 'Arabic',
      value: 'ar'
    },
    {
      label: 'Armenian',
      value: 'hy'
    },
    {
      label: 'Azerbaijani',
      value: 'az'
    },
    {
      label: 'Basque',
      value: 'eu'
    },
    {
      label: 'Belarusian',
      value: 'be'
    },
    {
      label: 'Bengali',
      value: 'bn'
    },
    {
      label: 'Bosnian',
      value: 'bs'
    },
    {
      label: 'Bulgarian',
      value: 'bg'
    },
    {
      label: 'Catalan',
      value: 'ca'
    },
    {
      label: 'Cebuano',
      value: 'ceb'
    },
    {
      label: 'Chinese (Simplified)',
      value: 'zh-CN'
    },
    {
      label: 'Chinese (Traditional)',
      value: 'zh-TW'
    },
    {
      label: 'Corsican',
      value: 'co'
    },
    {
      label: 'Croatian',
      value: 'hr'
    },
    {
      label: 'Czech',
      value: 'cs'
    },
    {
      label: 'Danish',
      value: 'da'
    },
    {
      label: 'Dutch',
      value: 'nl'
    },
    {
      label: 'English',
      value: 'en'
    },
    {
      label: 'Esperanto',
      value: 'eo'
    },
    {
      label: 'Estonian',
      value: 'et'
    },
    {
      label: 'Finnish',
      value: 'fi'
    },
    {
      label: 'French',
      value: 'fr'
    },
    {
      label: 'Frisian',
      value: 'fy'
    },
    {
      label: 'Galician',
      value: 'gl'
    },
    {
      label: 'Georgian',
      value: 'ka'
    },
    {
      label: 'German',
      value: 'de'
    },
    {
      label: 'Greek',
      value: 'el'
    },
    {
      label: 'Gujarati',
      value: 'gu'
    },
    {
      label: 'Haitian Creole',
      value: 'ht'
    },
    {
      label: 'Hausa',
      value: 'ha'
    },
    {
      label: 'Hawaiian',
      value: 'haw'
    },
    {
      label: 'Hebrew',
      value: 'iw'
    },
    {
      label: 'Hindi',
      value: 'hi'
    },
    {
      label: 'Hmong',
      value: 'hmn'
    },
    {
      label: 'Hungarian',
      value: 'hu'
    },
    {
      label: 'Icelandic',
      value: 'is'
    },
    {
      label: 'Igbo',
      value: 'ig'
    },
    {
      label: 'Indonesian',
      value: 'id'
    },
    {
      label: 'Irish',
      value: 'ga'
    },
    {
      label: 'Italian',
      value: 'it'
    },
    {
      label: 'Japanese',
      value: 'ja'
    },
    {
      label: 'Javanese',
      value: 'jw'
    },
    {
      label: 'Kannada',
      value: 'kn'
    },
    {
      label: 'Kazakh',
      value: 'kk'
    },
    {
      label: 'Khmer',
      value: 'km'
    },
    {
      label: 'Korean',
      value: 'ko'
    },
    {
      label: 'Kurdish',
      value: 'ku'
    },
    {
      label: 'Kyrgyz',
      value: 'ky'
    },
    {
      label: 'Lao',
      value: 'lo'
    },
    {
      label: 'Latin',
      value: 'la'
    },
    {
      label: 'Latvian',
      value: 'lv'
    },
    {
      label: 'Lithuanian',
      value: 'lt'
    },
    {
      label: 'Luxembourgish',
      value: 'lb'
    },
    {
      label: 'Macedonian',
      value: 'mk'
    },
    {
      label: 'Malagasy',
      value: 'mg'
    },
    {
      label: 'Malay',
      value: 'ms'
    },
    {
      label: 'Malayalam',
      value: 'ml'
    },
    {
      label: 'Maltese',
      value: 'mt'
    },
    {
      label: 'Maori',
      value: 'mi'
    },
    {
      label: 'Marathi',
      value: 'mr'
    },
    {
      label: 'Mongolian',
      value: 'mn'
    },
    {
      label: 'Myanmar (Burmese)',
      value: 'my'
    },
    {
      label: 'Nepali',
      value: 'ne'
    },
    {
      label: 'Norwegian',
      value: 'no'
    },
    {
      label: 'Nyanja (Chichewa)',
      value: 'ny'
    },
    {
      label: 'Pashto',
      value: 'ps'
    },
    {
      label: 'Persian',
      value: 'fa'
    },
    {
      label: 'Polish',
      value: 'pl'
    },
    {
      label: 'Portuguese (Portugal, Brazil)',
      value: 'pt'
    },
    {
      label: 'Punjabi',
      value: 'pa'
    },
    {
      label: 'Romanian',
      value: 'ro'
    },
    {
      label: 'Russian',
      value: 'ru'
    },
    {
      label: 'Samoan',
      value: 'sm'
    },
    {
      label: 'Scots Gaelic',
      value: 'gd'
    },
    {
      label: 'Serbian',
      value: 'sr'
    },
    {
      label: 'Sesotho',
      value: 'st'
    },
    {
      label: 'Shona',
      value: 'sn'
    },
    {
      label: 'Sindhi',
      value: 'sd'
    },
    {
      label: 'Sinhala (Sinhalese)',
      value: 'si'
    },
    {
      label: 'Slovak',
      value: 'sk'
    },
    {
      label: 'Slovenian',
      value: 'sl'
    },
    {
      label: 'Somali',
      value: 'so'
    },
    {
      label: 'Spanish',
      value: 'es'
    },
    {
      label: 'Sundanese',
      value: 'su'
    },
    {
      label: 'Swahili',
      value: 'sw'
    },
    {
      label: 'Swedish',
      value: 'sv'
    },
    {
      label: 'Tagalog (Filipino)',
      value: 'tl'
    },
    {
      label: 'Tajik',
      value: 'tg'
    },
    {
      label: 'Tamil',
      value: 'ta'
    },
    {
      label: 'Telugu',
      value: 'te'
    },
    {
      label: 'Thai',
      value: 'th'
    },
    {
      label: 'Turkish',
      value: 'tr'
    },
    {
      label: 'Ukrainian',
      value: 'uk'
    },
    {
      label: 'Urdu',
      value: 'ur'
    },
    {
      label: 'Uzbek',
      value: 'uz'
    },
    {
      label: 'Vietnamese',
      value: 'vi'
    },
    {
      label: 'Welsh',
      value: 'cy'
    },
    {
      label: 'Xhosa',
      value: 'xh'
    },
    {
      label: 'Yiddish',
      value: 'yi'
    },
    {
      label: 'Yoruba',
      value: 'yo'
    },
    {
      label: 'Zulu',
      value: 'zu'
    }
  ]
)
