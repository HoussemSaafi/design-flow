import { AzureVoiceItem } from '../../3rd-party/azure-types';

export const STORY_TELLER_SYSTEM_PROMPT = 'You are a story teller';

export const getObjectsAndSubjectsPrompt = (sceneDescription: string) => {
  return `
${STORY_TELLER_SYSTEM_PROMPT}
Here is the description of the scene:
${sceneDescription}
Log all subjects and objects in the scene.

Note:
- For some cases like a comic strip, there could be several scenes in one image, these scene could include same objects and subjects but described from different perspectives. Please do not return duplicated objects and subjects.
- There could be duplicated objects and subjects but described from different perspectives, which makes them look like different objects and subjects. Please do not return duplicated objects and subjects.
`
};

export const getCharacterDescriptionPrompt = (description: string, subjects: string[]) => {
  return `
${STORY_TELLER_SYSTEM_PROMPT}
Here is the description of the scene:
${description}

Log the character information for characters:
${subjects.join(',')}

Note:
- if there is information required that is not part of the scene description, then come up with it.
- there is always a relationship between all characters in the scene.They all know each other.
- the characters are unique and very different from each other.
- you must come up with a name for each character
- the name is not part of the scene description.
- there could be duplicated characters but described from different perspectives. Please do not return duplicated characters.
`;
}

export const getDialogPrompt = (options: {
  genre: string,
  language: string,
  sceneDescription: string,
  characterDescription: string,
}) => {
  const {genre, language, sceneDescription, characterDescription} = options;
  return `
${STORY_TELLER_SYSTEM_PROMPT}
Generate a fictional dialog with the following properties:
- of 100 to 150 words in total
- the dialog should be created in the genre of "${genre}"
- the story language is ${language}
- scene description:
${sceneDescription}
- character description:
${characterDescription}

Note: use something like the following format for the dialog:
Narrator: "<telling what the characters do>"
{{name of person 1 here}}: "<saying with emotion>"
Narrator: "<telling what the characters do>"
{{name of person 1 here}}: "<saying with emotion>"
{{name of person 2 here}}: "<saying with emotion>"
Narrator: "<telling what the characters do>"
...

Note, each person and also the Narrator frequently change between each other.
Note, the story only mentions people/animals mentioned in the context.
Note, there is a plot twist in the content of the story, you should not directly mentioning the word "plot twist".
Note, make sure the story is contextually reasonable.
Note, do not use abbreviated names
`
}

export const getEmotionalDialogSSMLPrompt = (options: {
  dialog: string,
  voices: Record<string, AzureVoiceItem[]>,
  characterDescription?: Record<string, any>,
}) => {
  const {dialog, voices, characterDescription} = options;
  return `
Generate the authentic SSML for the following dialog and character description:
dialog:
${dialog}
character description:
${characterDescription ? JSON.stringify(characterDescription, null, 2) : ''}

Example 1:
<speak xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xmlns:emo="http://www.w3.org/2009/10/emotionml" version="1.0" xml:lang="en-US">
  <voice name="en-US-NancyNeural" speaker="Ella" isNarrator="false">
    <mstts:express-as style="shouting">
      We are friends now, I don't understand why you don't discuss your plans
    </mstts:express-as>
  </voice>
  <voice name="en-GB-RyanNeural" speaker="Narrator" isNarrator="true">
    <mstts:express-as style="Default">I shouted.</mstts:express-as>
  </voice>
  <voice name="en-US-DavisNeural" speaker="Felix" isNarrator="false">
    <mstts:express-as style="unfriendly">
      I needed to make certain. You didn't attempt to harm me.
    </mstts:express-as>
  </voice>

  <voice name="en-US-NancyNeural" speaker="Ella" isNarrator="false">
    <mstts:express-as style="Default">
      I noticed he said "attempt" and not "intend", I had no reason to harm him.
    </mstts:express-as>
  </voice>

  <voice name="en-US-NancyNeural" speaker="Ella" isNarrator="false">
    <mstts:express-as style="terrified">
      I just wanted to help you, otherwise how can we escape from this planet?
    </mstts:express-as>
  </voice>

  <voice name="en-US-DavisNeural" speaker="Felix" isNarrator="false">
    <mstts:express-as style="sad">
      I don't have a chance to think about it, leave me alone please.
    </mstts:express-as>
  </voice>

  <voice name="en-GB-RyanNeural" speaker="Narrator" isNarrator="true">
    <mstts:express-as style="Default">
      he said.
    </mstts:express-as>
  </voice>

  <voice name="en-US-NancyNeural" speaker="Ella" isNarrator="false">
    <mstts:express-as style="Default">I didn't answer, and I turned around and closed the door.</mstts:express-as>
  </voice>
</speak>

Example 2:
<speak xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xmlns:emo="http://www.w3.org/2009/10/emotionml" version="1.0" xml:lang="en-GB">
  <voice name="en-GB-RyanNeural" speaker="Narrator" isNarrator="true">
    <mstts:express-as style="Default">
      Sara, and Ana, are back home from school.
    </mstts:express-as>
  </voice>

  <voice name="en-US-NancyNeural" speaker="Mum" isNarrator="false">
    <mstts:express-as style="friendly">How was school today?</mstts:express-as>
  </voice>

  <voice name="en-US-SaraNeural" speaker="Sara" isNarrator="false">
    <mstts:express-as style="whispering">I got a D in my Maths test.</mstts:express-as>
  </voice>

  <voice name="en-US-TonyNeural" speaker="Dad" isNarrator="false">
    <mstts:express-as style="shouting">What?</mstts:express-as>
  </voice>

  <voice name="en-US-AnaNeural" speaker="Ana" isNarrator="false">
    <mstts:express-as style="cheerful">
      Sara got an E!
    </mstts:express-as>
  </voice>

  <voice name="en-US-NancyNeural" speaker="Mum" isNarrator="false">
    <mstts:express-as style="angry">You need to study more. You can only watch TV at weekends.</mstts:express-as>
  </voice>

  <voice name="en-US-SaraNeural" speaker="Sara" isNarrator="false">
    <mstts:express-as style="terrified">No, Mum!</mstts:express-as>
  </voice>

  <voice name="en-US-TonyNeural" speaker="Dad" isNarrator="false">
    <mstts:express-as style="unfriendly">There are more important things in life than TV.</mstts:express-as>
  </voice>

  <voice name="en-GB-RyanNeural" speaker="Narrator" isNarrator="true">
    <mstts:express-as style="Default">
      Mum and Dad exist the room.
    </mstts:express-as>
  </voice>

  <voice name="en-US-AnaNeural" speaker="Ana" isNarrator="false">
    <mstts:express-as style="Default">Let’s get up early to do our homework tomorrow.</mstts:express-as>
  </voice>

  <voice name="en-US-SaraNeural" speaker="Sara" isNarrator="false">
    <mstts:express-as style="excited">Yes, then we can watch TV in the afternoon. </mstts:express-as>
    <mstts:express-as style="whispering">What do you want to watch?</mstts:express-as>
  </voice>

  <voice name="en-US-AnaNeural" speaker="Ana" isNarrator="false">
    <mstts:express-as style="excited">I like cartoons.</mstts:express-as>
  </voice>

  <voice name="en-US-SaraNeural" speaker="Sara" isNarrator="false">
    <mstts:express-as style="unfriendly">I don’t want to watch a cartoon!</mstts:express-as>
  </voice>
</speak>

Example 3:
<speak xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xmlns:emo="http://www.w3.org/2009/10/emotionml" version="1.0" xml:lang="zh-CN">
  <voice name="zh-CN-YunxiNeural" speaker="旁白" isNarrator="true">
    <mstts:express-as style="calm">在宁静的图书馆里，露西在纸上排列了一排等号，而艾玛则展开身子，阅读一本小说。</mstts:express-as>
  </voice>

  <voice name="zh-CN-XiaochenNeural" speaker="露西" isNarrator="false">
    <mstts:express-as style="excited">艾玛，看！我破解了斐波那契数列！</mstts:express-as>
  </voice>

  <voice name="zh-CN-YunxiNeural" speaker="旁白" isNarrator="true">
    <mstts:express-as style="calm">艾玛瞥了一眼露西的纸，然后又看向她的小说。</mstts:express-as>
  </voice>

  <voice name="zh-CN-XiaomoNeural" speaker="艾玛" isNarrator="false">
    <mstts:express-as style="friendly">太棒了，露西。但也许宇宙并不希望被解开。</mstts:express-as>
  </voice>

  <voice name="zh-CN-YunxiNeural" speaker="旁白" isNarrator="true">
    <mstts:express-as style="calm">一声轻柔的笑声从书堆中传来。</mstts:express-as>
  </voice>

  <voice name="zh-CN-XiaoruiNeural" speaker="汤普森女士" isNarrator="false">
    <mstts:express-as style="gentle">艾玛，数字中有智慧，字母亦然。</mstts:express-as>
  </voice>

  <voice name="zh-CN-YunxiNeural" speaker="旁白" isNarrator="true">
    <mstts:express-as style="calm">艾玛放下书，加入了露西。露西眼中竞争的火花黯淡了，取而代之的是温暖的同仁之情。他们与汤普森女士对视，接受她所提供的两条追求知识不同路径之间的平衡。</mstts:express-as>
  </voice>
</speak>

Note: Here is the complete list of the available voices:
voiceList = [${Object.keys(voices).map((group) => {
  return voices[group].map((voice) => {
    return JSON.stringify({
      Name: voice.Name,
      Gender: voice.Gender,
      VoiceType: voice.VoiceType,
      ShortName: voice.ShortName,
    }, null, 2)
  }).join(', ');
}).join(', ')}]

Note: Here is the list of speaking styles:
style="advertisement_upbeat"
style="affectionate"
style="angry"
style="assistant"
style="calm"
style="chat"
style="cheerful"
style="customerservice"
style="depressed"
style="disgruntled"
style="documentary-narration"
style="embarrassed"
style="empathetic"
style="envious"
style="excited"
style="fearful"
style="friendly"
style="gentle"
style="hopeful"
style="lyrical"
style="narration-professional"
style="narration-relaxed"
style="newscast"
style="newscast-casual"
style="newscast-formal"
style="poetry-reading"
style="sad"
style="serious"
style="shouting"
style="sports_commentary"
style="sports_commentary_excited"
style="whispering"
style="terrified"
style="unfriendly"

Note: Set roles like this: <mstts:express-as role={{<character role here>}} />
Note: define the emotions for every sentence according to the corresponding character description and sentence meaning
Note: Do not change dialog content
Note: Voice name in the SSML must be one of the voiceList above, use the voice according to the characterDescription
Note: When the sentence is not from a Narrator, then set isNarrator="false"
Note: same role should always use the same voice
`
};

export const getEmotionalTextSSMLPrompt = (options: {text: string, voices: Record<string, AzureVoiceItem[]>,} ) => {
  const {text, voices} = options;
  return `
You are a SSML generator. Try to log name, role, style and styleDegree for the following text:
${text}

Note: Find the most satisfied voice item from the given voices below and the name should be the ShortName of the voice item.
voices = [${Object.keys(voices).map((group) => {
  return voices[group].map((voice) => {
    return JSON.stringify({
      Gender: voice.Gender,
      VoiceType: voice.VoiceType,
      ShortName: voice.ShortName,
      WordsPerMinute: voice.WordsPerMinute,
      SampleRateHertz: voice.SampleRateHertz,
    }, null, 2)
  }).join(', ');
}).join(', ')}]

Note: The given roles:
["Girl", "Boy", "YoungAdultFemale", "YoungAdultMale", "OlderAdultFemale", "OlderAdultMale", "SeniorFemale", "SeniorMale"]

Note: The given styles:
style="advertisement_upbeat"
style="affectionate"
style="angry"
style="assistant"
style="calm"
style="chat"
style="cheerful"
style="customerservice"
style="depressed"
style="disgruntled"
style="documentary-narration"
style="embarrassed"
style="empathetic"
style="envious"
style="excited"
style="fearful"
style="friendly"
style="gentle"
style="hopeful"
style="lyrical"
style="narration-professional"
style="narration-relaxed"
style="newscast"
style="newscast-casual"
style="newscast-formal"
style="poetry-reading"
style="sad"
style="serious"
style="shouting"
style="sports_commentary"
style="sports_commentary_excited"
style="whispering"
style="terrified"
style="unfriendly"

Note: do not duplicate the voices, only one voice item should be generated
`
}